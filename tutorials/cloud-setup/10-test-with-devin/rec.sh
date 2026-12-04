#!/bin/bash
# rec.sh OUT SECONDS: record the 4K virtual display (avfoundation screen 1) at 60 fps with the real pointer.
ffmpeg -y -loglevel error -f avfoundation -capture_cursor 1 -framerate 60 -pixel_format nv12 -i "1:none" \
  -t "$2" -c:v h264_videotoolbox -b:v 30M -pix_fmt yuv420p "$1"
