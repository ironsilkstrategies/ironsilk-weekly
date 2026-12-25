#!/bin/bash
# v2.78 · minify every page script into min/ (pages load min/…). Edit the sources, then run: bash build.sh
set -e
cd "$(dirname "$0")"
T=${TERSER:-npx --yes terser@5}
mkdir -p min
# Dec 25 · five modules ship as they're written: min/ holds an exact copy of the source, not a minified one. Their tests (boxown1224,
# ctxlive1224, pbox1224, runner1224, shpub1222) run the source file and then check min/ is that same file, byte for byte, so what was
# tested is what the page loads; a minified copy fails it. A build still refreshes the five every time.
PLAIN=" desk-3d.js desk-ctx.js desk-mkc.js desk-pbox.js desk-ptier.js desk-shpub.js "
for f in $(grep -ho 'src="min/[a-z0-9-]*\.js' *.html | sed 's#src="min/##' | sort -u); do
  case "$PLAIN" in *" $f "*) cp "$f" "min/$f"; continue;; esac
  $T "$f" -c passes=1 -m --ecma 2020 -o "min/$f"
done
# v3.5.103 · the machine's 3D gamecast styles, written from the public app's (desk/gamecast.css)
node gamecast-css.mjs
ls -la min | awk 'NR>1{s+=$5}END{print "min total:",s}'
# v3.5.62 · build.json: the build every open machine asks for (shared.js buildCheck), written from shared.js so it can't drift
B=$(grep -o "PAGE_BUILD='[0-9a-z]*'" shared.js | head -1 | cut -d"'" -f2); V=$(grep -o "DESK_VER='[0-9.]*'" shared.js | head -1 | cut -d"'" -f2)
printf '{"build":"%s","ver":"%s"}\n' "$B" "$V" > build.json
echo "build.json: $B / v$V"
