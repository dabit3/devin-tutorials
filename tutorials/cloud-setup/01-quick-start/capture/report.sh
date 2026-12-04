#!/usr/bin/env bash
# Run by test.sh once the cloud session reports: one fixed frame on the top of the report table (the
# Blueprint and plugin rows), then a hard jump back to its end ("N of N items work"). Recorded as
# report.mkv; edit.py hard-cuts between the two frames, so the jump is never seen as a scroll.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}
export EVENTS=report_events.log; rm -f "$EVENTS"
SCROLLER="(()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n,m;while(n=w.nextNode())if(/^[0-9]+ of [0-9]+ items work/.test(n.textContent.trim()))m=n;let s=m.parentElement;while(!(s.scrollHeight>s.clientHeight+20&&/auto|scroll/.test(getComputedStyle(s).overflowY)))s=s.parentElement;return s})()"
TOP="(s=>{const h=[...s.querySelectorAll('th,td,div,span')].reverse().find(e=>e.textContent.trim()==='Item');s.scrollTop+=h.getBoundingClientRect().top-s.getBoundingClientRect().top-12})($SCROLLER)"
END="(s=>{s.scrollTop=s.scrollHeight})($SCROLLER)"
node act.mjs park 1300,700
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 1 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 report.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
sleep 0.3; node act.mjs mark rec_start; sleep 1
node act.mjs eval "$TOP" >/dev/null; sleep 0.5; node act.mjs mark table; sleep 5    # Blueprint + plugin rows
node act.mjs eval "$END" >/dev/null; sleep 0.5; node act.mjs mark end; sleep 5      # secrets rows, N of N items work
