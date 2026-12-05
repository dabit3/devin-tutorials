#!/bin/bash
cd "$(dirname "$0")"
for i in $(seq 1 120); do s=$(MATCH=sessions node cdp.mjs 9336 eval 'document.body.innerText.match(/\d+ of \d+[^\n]*|Session (finished|completed)[^\n]*|awaiting[^\n]*/gi)'); echo "$(date +%T) $s" | tr -d '\n'; echo; if echo "$s" | grep -qi "of"; then break; fi; sleep 20; done
