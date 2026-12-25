#!/usr/bin/env bash
# npm test — THE GATE (FIX-INDIA N3; family standard §15; docs/27).
#
# Engine tests and the browser checks, desktop and phone, every one of which was watched to
# fail by breaking the thing it holds. deploy.sh refuses to publish a tree that has not
# passed this — and "this tree" is exact: on success the git tree ids of app/ and tools/ AS
# TESTED are written to .git/bizzing-gate, and deploy.sh compares them with HEAD's. Test
# one tree and ship another, and it says so.
#
#   bash tools/test.sh           the gate (~15 min)
#   bash tools/test.sh --full    plus the long walks: verify, qc-paath, check-sabhyata
#   bash tools/test.sh --part 2/6   every sixth check, from the second: CI runs all six side by side, because the whole
#                                suite in one job outgrew its hour and was cut off with no verdict (25 Dec 2026)
#   bash tools/test.sh --list [--part 2/6]   say which checks, and run nothing
#   BIZZING_REPO=/path/to/repo bash tools/test.sh   test a snapshot of the tree, record it
#                                                    against that repository
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="${BIZZING_REPO:-$ROOT}"
cd "$ROOT"
SUITES="check-facts check-nagar check-css-compat check-subpath check-trust check-rewards check-home check-family check-motivation
        check-platform check-contrast check-onboard check-paath check-bhasha-path test-bhasha check-standard check-deploy check-feed check-names check-gita check-reading check-quiz
        check-games check-stage check-naksha check-panchang check-kaalnadi check-akshar check-katha check-ludo check-rangoli check-carrom check-pallanguzhi check-saga"
PART=""; LIST=0
while [ $# -gt 0 ]; do case "$1" in
  --full) SUITES="$SUITES verify qc-paath check-sabhyata";;
  --part) PART="${2:-}"; shift;;
  --list) LIST=1;;
  *) echo "test.sh: what is $1?"; exit 2;;
esac; shift; done
if [ -n "$PART" ]; then
  case "$PART" in [1-9]/[1-9]) ;; *) echo "test.sh: --part wants 2/6, not '$PART'"; exit 2;; esac
  i=0; P=""; for t in $SUITES; do [ $((i % ${PART#*/} + 1)) -eq "${PART%/*}" ] && P="$P $t"; i=$((i + 1)); done; SUITES="$P"
  [ -n "$SUITES" ] || { echo "test.sh: part $PART holds nothing"; exit 2; }
fi
if [ $LIST -eq 1 ]; then for t in $SUITES; do echo "$t"; done; exit 0; fi
fail=0
for t in $SUITES; do
  if [ ! -f "tools/$t.js" ]; then echo "MISSING tools/$t.js"; fail=1; continue; fi
  printf '%-20s ' "$t"
  start=$(date +%s)
  if out=$(node "tools/$t.js" 2>&1); then
    echo "ok   ($(( $(date +%s) - start ))s)"
  else
    echo "FAIL"; echo "$out" | grep -v '^  ok' | tail -20 | sed 's/^/    /'; fail=1
    # on CI, say it where anybody can read it: the log of a run needs a login, an annotation does not
    if [ -n "${GITHUB_ACTIONS:-}" ]; then echo "::error title=$t::$(echo "$out" | grep -v '^  ok' | grep -v '^ *$' | tail -12 | cut -c1-300 | sed 's/%/%25/g' | awk '{printf "%s%%0A", $0}')"; fi
  fi
done
if [ $fail -ne 0 ]; then echo; echo "THE GATE IS SHUT: fix what failed, then run it again."; exit 1; fi

# a part is not the whole: only the whole suite may open the gate
if [ -n "$PART" ]; then echo; echo "Part $PART passed."; exit 0; fi

# record exactly what passed: the tree ids of app/ and tools/ as they are on disk here
IDX=$(mktemp -u)
# start from HEAD's index, so a file git tracks counts even where .gitignore would skip it
# (tools/.art-raw is tracked and ignored at once — without this the gate could never open)
( cd "$REPO" && GIT_INDEX_FILE="$IDX" git read-tree HEAD && \
  GIT_INDEX_FILE="$IDX" git --work-tree="$ROOT" add -A app tools >/dev/null 2>&1 )
TREE=$(cd "$REPO" && GIT_INDEX_FILE="$IDX" git write-tree)
rm -f "$IDX"
APP_T=$(cd "$REPO" && git rev-parse "$TREE:app")
TOOLS_T=$(cd "$REPO" && git rev-parse "$TREE:tools")
echo "$APP_T $TOOLS_T" > "$(cd "$REPO" && git rev-parse --absolute-git-dir)/bizzing-gate"
echo; echo "THE GATE IS OPEN for app $APP_T · tools $TOOLS_T"
