#!/bin/sh
# 把母版 PNG 转成游戏用的图和推拉镜头视频（无声）。
# 用法：sh tools/make-media.sh <母版目录>，目录里要有 scene.png intro1.png intro2.png reveal-ok.png reveal-bad.png
set -e
SRC="$1"; cd "$(dirname "$0")/.."
FF="$(cd ../../../ && pwd)/ffmpeg"   # .tools/ffmpeg
mkdir -p img vid
"$FF" -loglevel error -y -i "$SRC/scene.png" -vf "scale=1080:1920:flags=lanczos" -c:v libwebp -quality 86 img/scene.webp
# 名字 秒数 起始缩放 结束缩放 焦点x 焦点y（0-1）
clip() {
  "$FF" -loglevel error -y -i "$SRC/$1.png" -vf "scale=1080:1920:flags=lanczos" -q:v 4 "img/$1.jpg"
  "$FF" -loglevel error -y -loop 1 -framerate 30 -i "$SRC/$1.png" -t "$2" -vf \
    "scale=2160:3840:flags=lanczos,zoompan=z='$3+($4-$3)*on/($2*30)':x='(iw-iw/zoom)*$5':y='(ih-ih/zoom)*$6':d=1:s=720x1280:fps=30,format=yuv420p" \
    -c:v libx264 -preset slow -crf 26 -movflags +faststart -an "vid/$1.mp4"
}
clip intro1 8.5 1.0 1.10 0.35 0.5
clip intro2 11 1.08 1.0 0.5 0.4
clip reveal-ok 11.5 1.0 1.10 0.5 0.4
clip reveal-bad 10 1.0 1.14 0.6 0.4
ls -la img vid
