#!/usr/bin/env bash
set -eu
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
cp -R src/main/assets "$temp/game"
cp tests/touch.js.in "$temp/game/touch.js"
sed -i '/<script src="ui.js"/i <script src="touch.js"></script>' "$temp/game/index.html"
"${CHROME_BIN:-google-chrome}" --headless --disable-gpu --disable-background-networking \
  --user-data-dir="$temp/profile" --window-size=412,892 --virtual-time-budget=1800 \
  --dump-dom "file://$temp/game/index.html" > "$temp/page"
grep 'data-smoke="passed"' "$temp/page" || { cat "$temp/page"; exit 1; }
