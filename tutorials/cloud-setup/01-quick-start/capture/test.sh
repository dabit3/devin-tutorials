#!/usr/bin/env bash
# Last real take, back in Devin Desktop after web.sh: click Test with Devin on the Cloud setup run card
# and record the new cloud session that starts with everything that was sent, until it reports.
# Prereqs: as take.sh, with the Cloud setup session still open and its environment ready.
set -euo pipefail
cd "$(dirname "$0")"
SCREEN=${SCREEN:-1}
export EVENTS=test_events.log; rm -f "$EVENTS"
osascript -e 'tell application "Devin" to activate'; sleep 1
node act.mjs park 1100,420
ffmpeg -loglevel error -y -f avfoundation -capture_cursor 1 -framerate 60 -pixel_format nv12 -i "$SCREEN:none" \
  -c:v h264_videotoolbox -b:v 45M -g 60 test.mkv & FF=$!
trap 'kill -INT $FF 2>/dev/null; wait $FF || true' EXIT
sleep 0.3; node act.mjs mark rec_start; sleep 2.5
node act.mjs click "Test with Devin" test; node act.mjs park 1300,700
for _ in $(seq 120); do                                                           # up to 10 min for the report
  node act.mjs text 20000 | grep -Eq '[0-9]+ of [0-9]+ items work' && break; sleep 5
done
node act.mjs mark report; sleep 8
kill -INT $FF; wait $FF || true; trap - EXIT
bash report.sh                                                                    # the report table, top then end
