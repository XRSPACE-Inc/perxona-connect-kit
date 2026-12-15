#!/usr/bin/env bash
# Opens a pull request with the changes a scheduled workflow left in the working
# tree, or updates the one that is already open. Does nothing without a change.
#
# Usage: propose-update.sh <branch> <title> <body-file> <path>...
# Needs GH_TOKEN with contents and pull-requests write access.
set -euo pipefail

branch=$1 title=$2 body_file=$3
shift 3

git add --all -- "$@"
if git diff --cached --quiet; then
  echo "No change, so no pull request is needed."
  exit 0
fi

gh auth setup-git
open_pr=$(gh pr list --head "$branch" --base main --state open --json number --jq '.[0].number // empty')

# Every push puts the pull request's checks back to waiting for approval, so an
# open pull request that already has this content is left alone.
if [ -n "$open_pr" ]; then
  git fetch --quiet --depth=1 origin "$branch"
  if git diff --cached --quiet FETCH_HEAD -- "$@"; then
    echo "Pull request #$open_pr already has this change."
    exit 0
  fi
fi

git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git switch --quiet --force-create "$branch"
git commit --quiet --message "$title"
git push --quiet --force origin "HEAD:refs/heads/$branch"

if [ -n "$open_pr" ]; then
  gh pr edit "$open_pr" --title "$title" --body-file "$body_file"
else
  gh pr create --base main --head "$branch" --title "$title" --body-file "$body_file"
fi
