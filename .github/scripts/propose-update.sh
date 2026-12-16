#!/usr/bin/env bash
# Pushes the changes a scheduled workflow left in the working tree to <branch>,
# and opens an issue with a link that creates the pull request. A person creates
# it because GitHub Actions may not open pull requests in this organization.
# An open pull request is updated instead. Without a change, closes both.
#
# Usage: propose-update.sh <branch> <title> <body-file> <path>...
# Needs GITHUB_REPOSITORY, ASSIGNEE, and GH_TOKEN with contents, issues and
# pull-requests write access.
set -euo pipefail

branch=$1 title=$2 body=$(cat "$3")
shift 3
marker="<!-- $branch -->"

# A fork can open a pull request from a branch of the same name, so only one
# whose branch is in this repository counts.
open_pr=$(gh api "repos/$GITHUB_REPOSITORY/pulls?state=open&base=main&head=${GITHUB_REPOSITORY%%/*}:$branch" \
  --jq "[.[] | select(.head.repo.full_name == \"$GITHUB_REPOSITORY\")][0].number // empty")
# Anyone can write the marker in an issue, so only the workflow's own count.
open_issue=$(gh api "repos/$GITHUB_REPOSITORY/issues?state=open&creator=github-actions%5Bbot%5D&per_page=100" \
  --jq "[.[] | select(.pull_request == null and ((.body // \"\") | contains(\"$marker\")))][0].number // empty")

git add --all -- "$@"
if git diff --cached --quiet; then
  echo "No change, so no pull request is needed."
  if [ -n "$open_pr" ]; then
    gh pr close "$open_pr" --comment 'Closing: main already matches the source, so this change is out of date.'
  fi
  if [ -n "$open_issue" ]; then
    gh issue close "$open_issue" --comment 'Closing: main matches the source.'
  fi
  exit 0
fi

gh auth setup-git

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
  gh pr edit "$open_pr" --title "$title" --body "$body"
  exit 0
fi

query=$(jq -rn --arg title "$title" --arg body "$body" '"title=\($title | @uri)&body=\($body | @uri)"')
issue_body="**[Create the pull request](https://github.com/$GITHUB_REPOSITORY/compare/main...$branch?expand=1&$query)**

$body

The next run after the merge closes this issue.

$marker"

if [ -n "$open_issue" ]; then
  gh issue edit "$open_issue" --title "$title" --body "$issue_body"
else
  gh issue create --title "$title" --body "$issue_body" --assignee "$ASSIGNEE"
fi
