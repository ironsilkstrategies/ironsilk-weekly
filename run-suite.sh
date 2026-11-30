#!/bin/sh
# TheDesk · the whole test suite, in parallel. A test counts as failing if it exits non-zero OR prints a line that starts with
# FAIL: many older tests always exit 0, so the exit code alone hides a broken check (pubapp1112 hid three that way on Nov 30).
# Usage: sh run-suite.sh   (JOBS=8 parallel by default; logs in $LOGS, default /tmp/thedesk-suite). Known flaky under load,
# rerun alone before believing them: perf_test, slow_test, home1123, missions3, sync1123, sgp_match_test.
L=${LOGS:-/tmp/thedesk-suite}; rm -rf "$L"; mkdir -p "$L"
ls *_test.js *_test.mjs | xargs -P "${JOBS:-8}" -I{} sh -c 'timeout 300 node "{}" > "'"$L"'/{}.log" 2>&1 || echo "EXIT   {}"'
for f in "$L"/*.log; do grep -q -E '^[[:space:]]*(FAIL|not ok)' "$f" && echo "FAILED $(basename "$f" .log)"; done
echo "$(ls "$L"/*.log | wc -l) suites run · logs in $L"
