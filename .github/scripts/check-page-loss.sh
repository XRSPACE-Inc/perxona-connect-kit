#!/usr/bin/env bash
# Fails when regenerating deleted a committed page or cut one to less than half
# its size, which more often means a broken conversion than an edited handbook.
#
# Usage: check-page-loss.sh <path>...
set -euo pipefail

pages=$(mktemp)
trap 'rm -f "$pages"' EXIT
git ls-tree -r -z --name-only HEAD -- "$@" > "$pages"

lost=0
while IFS= read -r -d '' page; do
  before=$(git cat-file -s "HEAD:$page")
  after=0
  if [ -f "$page" ]; then after=$(wc -c < "$page"); fi
  if [ $((after * 2)) -lt "$before" ]; then
    echo "::error::$page went from $before to $((after)) bytes"
    lost=1
  fi
done < "$pages"

if [ "$lost" = 1 ]; then
  echo "If the handbook really dropped this content, run the workflow by hand with allow_page_loss."
  exit 1
fi
