#!/bin/bash
# rec.sh OUT SECONDS: record the 4K virtual display (the second AVFoundation screen) at 60 fps with the real pointer.
# AVFoundation numbers cameras and screens in one list, so look up the index of "Capture screen 1".
IDX=${SCREEN_INDEX:-$(ffmpeg -hide_banner -f avfoundation -list_devices true -i "" 2>&1 | sed -n 's/.*\[\([0-9]*\)\] Capture screen 1$/\1/p')}
[ -n "$IDX" ] || { echo "virtual display not found; set SCREEN_INDEX" >&2; exit 1; }
ffmpeg -y -loglevel error -f avfoundation -capture_cursor 1 -framerate 60 -pixel_format nv12 -i "$IDX:none" \
  -t "$2" -c:v h264_videotoolbox -b:v 30M -pix_fmt yuv420p "$1"
