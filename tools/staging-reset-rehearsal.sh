#!/bin/bash
# Rehearses staging-reset.yml's git logic against a throwaway local "GitHub".
# Run: bash tools/staging-reset-rehearsal.sh  (needs only git; touches nothing outside a temp folder)
set -u
T=$(mktemp -d); cd $T
git init -q --bare origin.git; git clone -q origin.git w 2>/dev/null; cd w
C(){ git -c user.name=t -c user.email=t@t commit -q --allow-empty -m "$1"; }
C base; git push -q origin HEAD:main 2>/dev/null
git checkout -q -b s; C "draft A (approved later)"; C "draft B (rejected)"; git push -q origin s:staging 2>/dev/null

preview(){ git fetch -q origin main staging; echo "  version code: $(git rev-parse origin/staging)"; echo "  drafts:"; git log --no-merges --format='    - %s' origin/main..origin/staging; }
reset(){ # $1 = expected version code from preview
  git fetch -q origin main staging; ACTUAL=$(git rev-parse origin/staging)
  case "$ACTUAL" in "$1"*) ;; *) echo "  STOPPED: staging changed since preview; nothing changed"; return 1;; esac
  [ -n "${RACE:-}" ] && { (cd ../w2 && git fetch -q && git checkout -q -B staging origin/staging && C "draft C (other AI, mid-reset)" && git push -q origin staging 2>/dev/null); echo "  (simulated: another AI pushed to staging just now)"; }
  name="staging-backup/$(date -u +%H%M%S%N)"; git push -q origin "$ACTUAL:refs/heads/$name" 2>/dev/null
  if ! git push -q --force-with-lease=refs/heads/staging:"$ACTUAL" origin "$(git rev-parse origin/main):refs/heads/staging" 2>/dev/null; then echo "  REFUSED by GitHub lease: staging moved at last moment; nothing reset (backup $name kept)"; return 1; fi
  git fetch -q origin; [ "$(git rev-parse origin/staging)" = "$(git rev-parse origin/main)" ] && echo "  RESET OK: staging == main; backup $name"
}
git clone -q ../origin.git ../w2 2>/dev/null

echo "1) Preview (no changes):"; preview; P1=$(git rev-parse origin/staging)
echo "2) Another AI changes staging after the preview, then reset with old code:"
(cd ../w2 && git fetch -q && git checkout -q -B staging origin/staging && C "draft D (other AI, after preview)" && git push -q origin staging 2>/dev/null)
reset "${P1:0:12}"
echo "3) New preview, then a race: another AI pushes between check and overwrite:"; preview; P2=$(git rev-parse origin/staging)
RACE=1 reset "${P2:0:12}"; git fetch -q origin; echo "  staging still has: $(git log --format=%s -1 origin/staging)"
echo "4) Fresh preview, reset with correct code, nobody interferes:"; preview; P3=$(git rev-parse origin/staging); reset "${P3:0:12}"
echo "5) Backups can restore a removed draft:"; git ls-remote --heads origin | awk '{print "  "$2}'
B=$(git ls-remote --heads origin 'staging-backup/*' | tail -1 | awk '{print $2}'); git fetch -q origin "$B"; echo "  latest backup contains: $(git log --format=%s FETCH_HEAD | tr '\n' '|')"
echo "6) main untouched: $(git log --format=%s origin/main | tr '\n' '|')"
