#!/usr/bin/env bash
# Builds edit/lift.mp4, the 1.8 s lift-and-shift handoff: the last Desktop frame (every card Sent) lifts,
# shifts up and out while the first Cloud run-page frame rises in and settles. Run after the captures.
set -euo pipefail
cd "$(dirname "$0")"
C=../capture; M="split[a][b];[b]crop=64:56:3712:0[p];[a][p]overlay=3776:0"
ffmpeg -loglevel error -y -ss 3.58 -i $C/sent.mkv -frames:v 1 -filter_complex "$M" liftA.png
ffmpeg -loglevel error -y -ss 1.3 -i $C/web.mkv -frames:v 1 -filter_complex "$M" liftB.png
rm -rf lift && mkdir lift && ./cards lift liftA.png liftB.png lift 108
ffmpeg -loglevel error -y -framerate 60 -i lift/f%04d.png -c:v libx264 -crf 12 -pix_fmt yuv420p lift.mp4
