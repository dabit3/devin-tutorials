#!/bin/bash
# rec.sh <out.mp4> : records the 1920x1080@2x virtual display (avfoundation screen index 1) at 60 fps until SIGINT
exec ffmpeg -nostdin -hide_banner -loglevel error -f avfoundation -capture_cursor 0 -framerate 60 -pixel_format nv12 -i "1:none" -c:v h264_videotoolbox -b:v 60M -pix_fmt yuv420p -y "$1"
