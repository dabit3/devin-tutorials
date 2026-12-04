#!/bin/bash
# rec.sh OUT.mov : records the 3840x2160 virtual display (avfoundation index $VD, default 1) at 60 fps with the real pointer
exec ffmpeg -y -loglevel error -f avfoundation -capture_cursor 1 -framerate 60 -pixel_format nv12 -i "${VD:-1}:none" -c:v h264_videotoolbox -b:v 45M -g 120 "$1"
