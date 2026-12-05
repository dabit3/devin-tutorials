#!/bin/bash
# rec.sh start <name> | stop — background 4K60 capture of the capture display
cd "$(dirname "$0")" && mkdir -p raw
if [ "$1" = start ]; then
  nohup ffmpeg -hide_banner -loglevel error -y -f avfoundation -capture_cursor ${CURSOR:-1} -framerate 60 -pixel_format nv12 -i "1:none" -c:v h264_videotoolbox -b:v 20M -r 60 "raw/$2.mp4" > "raw/$2.log" 2>&1 < /dev/null & echo $! > raw/rec.pid
else kill -INT "$(cat raw/rec.pid)"; sleep 3; fi
