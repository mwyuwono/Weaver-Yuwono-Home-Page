#!/bin/zsh
# Untextured massing views of the proposed rear (clay=1) for use as rendering references.
# Second pass with &garden=1 keeps the planting as clay massing (suffix -garden).
# Needs the static server from the repo root: python3 -m http.server 8765. Usage: ./render-clay.sh [outdir]
set -e
OUT=${1:-../../.claude/preview/rome-clay}
mkdir -p "$OUT"
curl -sf -o /dev/null http://localhost:8765/tools/rome-rear-3d/out/checks.json || { echo "static server on :8765 is not running" >&2; exit 1; }
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
BASE="http://localhost:8765/tools/rome-rear-3d/viewer.html"
shot() { # name query width height
  local n=$1${G:+-garden}; set -- $n "${@:2}"
  rm -f "$OUT/$1.png"
  "$CHROME" --headless=new --user-data-dir="$(mktemp -d)" --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=$3,$4 --virtual-time-budget=30000 --screenshot="$OUT/$1.png" "$BASE?$2&clay=1${G:+&garden=1}&shot=1" >/dev/null 2>&1
  [[ -s "$OUT/$1.png" ]] || { echo "render failed: $1" >&2; exit 1; }
  echo "$OUT/$1.png"
}
shot 01-rear-elevation "view=rear&mode=proposed" 2400 1500
shot 02-aerial-northeast "view=axo&mode=proposed" 2400 1600
shot 03-aerial-northwest "view=custom&pos=-18,88,48&tgt=30,38,8&mode=proposed" 2400 1600
shot 04-over-north-wall "view=custom&pos=30,76,29&tgt=33,40,9&fov=62&mode=proposed" 2400 1600
shot 05-porch-front "view=custom&pos=43.6,60.2,5.4&tgt=43.6,40,8.5&fov=62&mode=proposed" 2400 1600
shot 06-from-gate "view=gate&mode=proposed" 2400 1600
shot 07-garage-side "view=garage-side&mode=proposed" 2400 1600
shot 08-from-piazza "view=custom&pos=43.6,36.5,5.4&tgt=43.6,66,7&fov=62&mode=proposed" 2400 1600
shot 09-courtyard-northeast "view=custom&pos=52.5,57,5.4&tgt=24,36,9&fov=62&mode=proposed" 2400 1600
for cam in IMG_0429 IMG_0430; do
  W=$(node -e "console.log(require('./cameras/$cam.camera.json').width)"); H=$(node -e "console.log(require('./cameras/$cam.camera.json').height)")
  shot 10-photo-match-$cam "view=photo&cam=$cam&mode=proposed" $W $H
done
