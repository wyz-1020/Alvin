"""Read selected textbook pages from stdin. No uploaded file is saved or executed."""
import base64
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from zipfile import ZipFile
from xml.etree import ElementTree

def output(**result):
    sys.stdout.buffer.write(json.dumps(result, ensure_ascii=False).encode('utf8'))

def ocr(images):
    if not images or os.name != 'nt':
        return []
    ps = Path(__file__).with_name('textbook-ocr.ps1').read_text(encoding='utf8')
    cmd = [os.path.join(os.environ['SystemRoot'], 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
           '-NoProfile', '-NonInteractive', '-Command', ps]
    data = b''.join(base64.b64encode(img) + b'\n' for img in images)
    run = subprocess.run(cmd, input=data, capture_output=True, timeout=75, creationflags=subprocess.CREATE_NO_WINDOW)
    if run.returncode:
        return []
    return [base64.b64decode(line).decode('utf8') for line in run.stdout.splitlines()]

def office(raw, kind):
    with ZipFile(io.BytesIO(raw)) as z:
        names = ['word/document.xml'] if kind == 'docx' else sorted(
            (n for n in z.namelist() if re.fullmatch(r'ppt/slides/slide\d+\.xml',n)),
            key=lambda n: int(re.search(r'(\d+)\.xml',n)[1]))
        if len(names)>1500 or sum(z.getinfo(n).file_size for n in names)>32*1024**2:
            raise ValueError()
        pages = []
        for name in names:
            xml = z.read(name)
            if b'<!DOCTYPE' in xml.upper():
                raise ValueError()
            lines = []
            for p in ElementTree.fromstring(xml).iter():
                if p.tag.endswith('}p'):
                    lines.append(''.join(t.text or '' for t in p.iter() if t.tag.endswith('}t')))
            pages.append('\n'.join(lines))
        return pages

def extract(raw, kind, start, end):
    pages, scanned, missed, web = {}, [], [], set()
    document = None
    if kind in ('pptx','docx'):
        source = office(raw,kind)
        total = len(source)
    else:
        import pymupdf as pdf
        document = pdf.open(stream=raw, filetype=kind)
        if document.needs_pass:
            return output(error='请先解除 PDF 密码保护，再上传。')
        total = document.page_count
    if start<1 or start>total or end and end<start:
        return output(error=f'文件共 {total} 页，请检查页码。')
    stop = min(end or total,total)
    # Bound the OCR batch. The response always reports the actual range.
    images = []
    for n in range(start,stop+1):
        if not document:
            pages[n] = source[n-1]
            continue
        page = document[n-1]
        text = page.get_text('text',sort=True).strip() if kind=='pdf' else ''
        chars = len(''.join(text.split()))
        largest=max((pdf.Rect(b['bbox']) & page.rect for b in page.get_image_info()),key=lambda r:r.get_area(),default=pdf.Rect()) if chars<500 else pdf.Rect()
        if chars<50 or largest.get_area()>page.rect.get_area()*.2:
            if len(images)>=16:
                break
            # For web printouts, keep the page photograph without the surrounding web UI.
            clip=largest if '知乎' in text and largest.get_area()>page.rect.get_area()*.2 else page.rect
            if clip is largest:
                web.add(n)
            scale = min(4,2050/max(clip.width,clip.height))
            pix = page.get_pixmap(matrix=pdf.Matrix(scale,scale),clip=clip,colorspace=pdf.csRGB,alpha=False)
            images.append(pix.tobytes('png'))
            scanned.append(n)
        pages[n]=text
    if images:
        lines = ocr(images)
        for i,n in enumerate(scanned):
            txt=lines[i].strip() if i<len(lines) else ''
            if txt and n in web:
                txt='\n'.join(s for j,s in enumerate(txt.splitlines()) if j>=5 or not re.search(
                    r'PDF可下载|电子版.{0,6}高清|^.{0,2}乎$|登录即可查看|小学电子课本',s,re.I))
            if txt:
                pages[n]=txt
            else:
                missed.append(n)
    data = []
    for n,v in pages.items():
        v = '\n'.join(s.strip() for s in v.splitlines() if s.strip())
        if v:
            data.append(f'【第 {n} 页】\n{v}' if len(pages)>1 or kind in ('pdf','pptx') else v)
    merged='\n\n'.join(data)
    if not merged:
        return output(error='未识别到正文。请改选有文字的页面，或将教材内容粘贴到文字框中。')
    output(text=merged[:300000],start=start,end=max(pages),total=total,ocr=len(scanned)-len(missed),missed=missed,truncated=len(merged)>300000)

if __name__=='__main__':
    try:
        extract(sys.stdin.buffer.read(),sys.argv[1],int(sys.argv[2]),int(sys.argv[3]))
    except ImportError:
        output(error='本机缺少 PyMuPDF。请安装后再读取 PDF 或图片，也可以直接粘贴文字。')
    except Exception:
        output(error='读取失败，请检查文件格式、页码和密码，或粘贴教材正文。')
