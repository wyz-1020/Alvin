#!/bin/zsh
# 双击启动：开本机服务，再用 Chrome 打开小镇。加 demo 参数从花园和工坊已修好的地方开始
cd "${0:A:h}" || exit 1
PAGE="${1:+/town-$1}"; PAGE="${PAGE:-/town}"
URL=http://127.0.0.1:17643
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin"
NODE="$(command -v node)"
if [[ -z "$NODE" ]]; then for n in "$HOME"/.nvm/versions/node/*/bin/node(NOn) "$HOME"/.volta/bin/node(N); do [[ -x "$n" ]] && NODE="$n" && break; done; fi
if [[ -z "$NODE" ]]; then echo "没有找到 Node.js，请先安装 22 或更高版本。"; echo "也可以直接双击 Alvin-Town.html，小镇不用联网也能玩。"; read -k1 "?按任意键关闭"; exit 1; fi
ready() { curl -s -m 2 "$URL/api/status" | grep -q '"app":"Alvin"'; }
open_page() { open -a "Google Chrome" "$URL$PAGE" 2>/dev/null || open "$URL$PAGE"; }
if ready; then
  if [[ "$(curl -s -m 5 -o /dev/null -w '%{http_code}' "$URL/town")" != 200 ]]; then echo "17643 端口上是另一个版本的小镇服务，请先关掉它再试。"; read -k1 "?按任意键关闭"; exit 1; fi
  echo "小镇已经在运行，直接打开。"; open_page; exit 0
fi
echo "Elvin小镇启动中，演示时请不要关掉这个窗口。关掉窗口就停止服务。"
( for i in {1..40}; do sleep .25; ready && open_page && break; done ) &
# 密钥只从这台 Mac 的钥匙串读，只交给本机服务，不显示也不存文件。读不到就按未连接运行
KEY="$(security find-generic-password -a alvin -s alvin-deepseek -w 2>/dev/null)"
if [[ -n "$KEY" ]]; then export DEEPSEEK_API_KEY="$KEY" ALVIN_AUTO=1; fi; unset KEY
exec "$NODE" alvin-server.cjs
