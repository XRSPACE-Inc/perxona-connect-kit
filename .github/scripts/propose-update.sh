#!/usr/bin/env bash
# Pushes the changes a scheduled workflow left in the working tree to a branch,
# and opens an issue with a link that creates the pull request. A person creates
# it, because GitHub does not start CI by itself on one the workflow's token
# opens. Without a change it opens nothing, and closes the open issue.
#
# Usage: propose-update.sh <branch> <title> <body-file> <path>...
# Needs GITHUB_REPOSITORY, and GH_TOKEN with contents and issues write access and
# pull-requests read access.
set -euo pipefail

branch=$1 title=$2 body_file=$3
shift 3

# Anyone can open an issue that contains the marker, so only the workflow's own count.
marker="<!-- propose-update: $branch -->"
issue=$(gh api "repos/$GITHUB_REPOSITORY/issues?state=open&creator=github-actions%5Bbot%5D&per_page=100" \
  --jq "[.[] | select(.pull_request == null and ((.body // \"\") | contains(\"$marker\")))][0].number // empty")

git add --all -- "$@"
if git diff --cached --quiet; then
  echo "No change, so no pull request is needed."
  if [ -n "$issue" ]; then
    gh issue close "$issue" --comment 'Closing: main already matches the source.'
  fi
  exit 0
fi

# A push with the workflow's token does not start CI, so it would leave an open
# pull request without its required check. Whatever is newer waits for the first
# run after the merge. A fork's branch of the same name does not count.
open_pr=$(gh api "repos/$GITHUB_REPOSITORY/pulls?state=open&base=main&head=${GITHUB_REPOSITORY%%/*}:$branch" \
  --jq "[.[] | select(.head.repo.full_name == \"$GITHUB_REPOSITORY\")][0].number // empty")
if [ -n "$open_pr" ]; then
  echo "Pull request #$open_pr is open, so its branch is left alone."
  exit 0
fi

gh auth setup-git

if [ -n "$(git ls-remote origin "refs/heads/$branch")" ] &&
  git fetch --quiet --depth=1 origin "$branch" &&
  git diff --cached --quiet FETCH_HEAD -- "$@"; then
  echo "Branch $branch already has this change."
else
  git config user.name 'github-actions[bot]'
  git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
  git switch --quiet --force-create "$branch"
  git commit --quiet --message "$title"
  git push --quiet --force origin "HEAD:refs/heads/$branch"
fi

# The link closes the issue by its number, so the issue has to exist first.
if [ -z "$issue" ]; then
  issue_url=$(gh issue create --title "$title" --body "$marker")
  issue=${issue_url##*/}
fi

query=$(jq -nr --arg title "$title" --arg body "$(cat "$body_file")

Closes #$issue" '"quick_pull=1&title=\($title | @uri)&body=\($body | @uri)"')
gh issue edit "$issue" --title "$title" --body "$(cat "$body_file")

**[Create the pull request](https://github.com/$GITHUB_REPOSITORY/compare/main...$branch?$query)**, read the
diff, then select **Enable auto-merge**. It merges once \`CI result\` is green, and closes this issue.
Do not push to the branch \`$branch\`; a later run can overwrite it.

$marker"
