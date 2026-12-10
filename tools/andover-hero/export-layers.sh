#!/bin/sh
# Rebuilds the hero layers and the static fallback from the three source images.
# Usage: ./export-layers.sh <background.jpeg> <midground.png> <foreground.png>
set -eu
[ $# -eq 3 ] || { echo "usage: $0 background midground foreground" >&2; exit 1; }
out="$(cd "$(dirname "$0")/../../projects/assets/images" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

# The shader's lamp glow, baked into the fallback so the canvas fades in without a colour shift.
# Same numbers as midgroundFragmentShader (added in linear light; fx rows count from the top).
pool='exp(-14*(((i/w-0.35)*1.85)^2+((1-j/h)-0.25)^2))*0.045'

for w in 2560 1600; do
  magick "$1" -resize "${w}x" -strip "$tmp/bg.png"
  magick "$2" -resize "${w}x" -strip "$tmp/mid.png"
  magick "$3" -resize "${w}x" -strip "$tmp/fg.png"
  for layer in bg mid fg; do
    cwebp -quiet -q 88 -alpha_q 100 -exact "$tmp/$layer.png" -o "$out/andover-trask-hero-$layer-$w.webp"
  done
  magick "$tmp/mid.png" -colorspace RGB \
    -channel R -fx "u+$pool" -channel G -fx "u+$pool*0.93" -channel B -fx "u+$pool*0.80" +channel \
    -colorspace sRGB "$tmp/mid-lit.png"
  magick "$tmp/bg.png" "$tmp/mid-lit.png" -composite "$tmp/fg.png" -composite "$tmp/flat.png"
  cwebp -quiet -q 88 "$tmp/flat.png" -o "$out/andover-trask-hero-fallback-$w.webp"
done
# Soft copy of the background that the shader fades to as the page scrolls.
magick "$1" -resize 640x -blur 0x1.5 -strip "$tmp/bg-blur.png"
cwebp -quiet -q 82 "$tmp/bg-blur.png" -o "$out/andover-trask-hero-bg-blur.webp"
magick "$tmp/flat.png" -resize 900x "$tmp/flat-900.png"
cwebp -quiet -q 86 "$tmp/flat-900.png" -o "$out/andover-trask-hero-fallback-900.webp"
ls -l "$out"/andover-trask-hero-*
