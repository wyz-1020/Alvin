# 小镇的 AI 接口

想法分析和教学报告，与「请 AI 看看这段过程」走同一条服务端通道。换模型时只换请求发给谁，提问和回复核对都不用动。

## 通道

`POST /api/chat`，`Content-Type: application/json`，请求头 `X-Alvin: 1`，用 `role` 区分。

服务端统一从 `alvin-server.cjs` 的 `generate(secret, input, request, signal)` 进。线上版传入自己的 `secret` 和 `request` 就能换成平台模型。需要做三件事：

1. 允许的 `role` 名单里加上 `townmind` 和 `townreport`。
2. 用途说明里给这两个 `role` 起名，例如「想法分析」「教学报告」。
3. 请求体上限放到 90000 字节，等待时间至少 35 秒。回复没按约定写时，服务端会自动再问一次，最多两次调用。

题目、参考答案、常见错误和知识点都从本机题库取，不收网页传来的。对错由题库判定。

## 想法分析 `townmind`

入参：

```json
{"role": "townmind", "place": "garden", "task": "pond", "steps": [
  {"type": "first", "value": 12, "words": "下底 4 米乘高 3 米"},
  {"type": "hint"},
  {"type": "revise", "value": 9, "words": "两个梯形拼起来，再除以 2"},
  {"type": "quiz", "value": 12, "words": "(3.5 + 4.5) × 3 ÷ 2"}
]}
```

- `place`、`task` 见 [记录格式.md](记录格式.md)。
- `type` 可以是 `first` 初想、`hint` 求助、`revise` 修改、`reason` 理由、`quiz` 小题。`hint` 不带别的字段。
- `value` 是孩子写的数，密铺第一题是图形名，没有就是 `null`。`words` 是孩子原话，最多取 200 字。
- `steps` 最多 80 条，不带姓名、代号和时间。

返回：

```json
{"kind": "mind", "text": "孩子的想法", "model": "…", "created": 1798276448664, "parts": {
  "think": {"text": "当时怎么想", "turns": [1]},
  "slip": {"text": "错在哪一步", "turns": [1]},
  "mend": {"text": "怎么改过来的", "turns": [2]}
}}
```

`turns` 是第几条记录，从 1 数起，不算 `hint`。网页按它取出孩子的原话来显示，不用模型转述。没有写错过，或者还没改对时，`slip`、`mend` 用固定文字，不采用模型写的。

## 教学报告 `townreport`

入参：

```json
{"role": "townreport",
 "levels": {"round": 0, "unit": 0, "para": 3, "tri": 3, "trap": 2, "mix": 0, "tile": 0},
 "tasks": [{"place": "garden", "task": "pond", "steps": []}]}
```

- `levels` 是本机算好的达标：0 还没有记录，1 快达标，2 还没达标，3 已达标。知识点编号见 `town-points.js`，七个都要有。
- `tasks` 只放有记录的题，`steps` 和上面一样，不能为空。

返回：

```json
{"kind": "report", "text": "接下来怎么教", "model": "…", "created": 1798276448664,
 "now": "孩子现在的情况",
 "needs": [{"point": "trap", "why": "缺的是哪一步想法", "refs": [{"key": "garden.pond", "n": 2}]}],
 "activity": "下节课的活动",
 "questions": ["可以这样问", "可以这样问"],
 "practice": [{"key": "puzzle.pond", "why": "为什么选这题"}],
 "watch": "下次看什么"}
```

`refs` 指某道题的第几条记录。`practice` 只能是题库里的题，题面和答案由网页从题库显示。没有还没达标或快达标的知识点时，`needs` 是空数组。

## 回复怎么核对

不合格就当作没收到，不显示：

- 引用的记录不存在，或者要补的知识点其实还没有记录。
- 算式算得不对，或者出现了记录和题目里都没有的数。
- 活动里用了孩子算错的数。提问里用了，只去掉那一句。
- 选了题库外的练习，超过字数，带网址。

说孩子已经做过的事时，引号里的话在记录里找不到，就去掉引号，不当成孩子的原话。

这些核对管不住所有说法，所以页面上一直标着“请老师核对”。

## 出错时

| 状态 | 意思 |
| --- | --- |
| 400 | 入参不完整 |
| 401 | 没有连上模型 |
| 503 | 模型没有回应、超时，或两次都没按约定写 |

返回体是 `{"error": "说明文字", "code": "…"}`。网页提示可以再试，记录和达标照常显示。
