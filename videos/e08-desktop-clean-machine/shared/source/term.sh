#!/usr/bin/env bash
# term.sh — what the recorded xterm runs: the flow, then the "done" marker that
# lets session.sh assemble the video.
bash /scenario/flow.sh
echo
echo "[flow] finished — assembling the video (captions + speed-up) in the background"
touch /out/.flow-done
sleep 86400
