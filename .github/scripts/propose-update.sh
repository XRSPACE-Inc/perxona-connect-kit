#!/usr/bin/env bash
# Pushes the changes a scheduled workflow left in the working tree to <branch>,
# and opens an issue with a link that creates the pull request. A person creates
# it because GitHub Actions may not open pull requests in this organization.
# An open pull request is left as it is. Without a change, closes both.
#
# Usage: propose-update.sh <branch> <title> <body-file> <path>...
# Needs GITHUB_REPOSITORY, and GH_TOKEN with contents, issues and pull-requests
# write access. ASSIGNEES is a comma-separated list of accounts.
set -euo pipefail

branch=$1 title=$2 body=$(cat "$3")
shift 3
marker="<!-- $branch -->"

# A fork can open a pull request from a branch of the same name, so only one
# whose branch is in this repository counts.
open_pr=$(gh api "repos/$GITHUB_REPOSITORY/pulls?state=open&base=main&head=${GITHUB_REPOSITORY%%/*}:$branch" \
  --jq "[.[] | select(.head.repo.full_name == \"$GITHUB_REPOSITORY\")][0].number // empty")
# Anyone can write the marker in an issue, so only the workflow's own count.
issue=$(gh api "repos/$GITHUB_REPOSITORY/issues?state=open&creator=github-actions%5Bbot%5D&per_page=100" \
  --jq "[.[] | select(.user.login == \"github-actions[bot]\" and .pull_request == null
    and ((.body // \"\") | contains(\"$marker\")))][0] // empty")
open_issue=$(jq -r '.number' <<< "$issue")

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
pushed=''
if git fetch --quiet --depth=2 origin "refs/heads/$branch" 2> /dev/null &&
  git diff --cached --quiet FETCH_HEAD -- "$@"; then
  pushed=$(git rev-parse FETCH_HEAD)
fi

# A push with the workflow's token does not start the checks, so it would hold up
# a pull request that already has auto-merge on, and change what was reviewed.
# Whatever is newer gets its own issue on the first run after the merge.
if [ -n "$open_pr" ]; then
  if [ -n "$pushed" ]; then
    echo "Pull request #$open_pr already has this change."
  else
    echo "::warning::Pull request #$open_pr is open and does not have the newest change. Merge or close it, then run this again."
  fi
  exit 0
fi

# The issue names the commit only once it has the link, so a run that failed
# halfway is finished here. A branch behind main is pushed again, because it may
# conflict.
if [ -n "$pushed" ] && [ "$(git rev-parse "$pushed^")" = "$(git rev-parse HEAD)" ] &&
  jq -e --arg sha "$pushed" '.body | contains($sha)' <<< "$issue" > /dev/null; then
  echo "Issue #$open_issue already proposes this change."
  exit 0
fi

git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git switch --quiet --force-create "$branch"
git commit --quiet --message "$title"
git push --quiet --force origin "HEAD:refs/heads/$branch"

# The pull request closes the issue by its number, so the issue has to exist
# before the link can be written.
if [ -z "$open_issue" ]; then
  issue_url=$(gh issue create --title "$title" --body "$body

$marker")
  open_issue=${issue_url##*/}
fi

query=$(jq -rn --arg title "$title" --arg body "$body

Closes #$open_issue" '"title=\($title | @uri)&body=\($body | @uri)"')
gh issue edit "$open_issue" --title "$title" --body "**[Create the pull request](https://github.com/$GITHUB_REPOSITORY/compare/main...$branch?expand=1&$query)**

$body

The workflow pushed $(git rev-parse HEAD). Before merging, check that it is the pull request's only commit.
Merging the pull request closes this issue.

$marker"

# Last, and not fatal: an account that cannot be assigned must not cost the link.
# One at a time, because one bad name fails the whole call.
IFS=', ' read -ra assignees <<< "${ASSIGNEES:-}"
if [ ${#assignees[@]} = 0 ]; then
  echo "::warning::Issue #$open_issue has no assignee. Set the repository variable UPDATE_ASSIGNEES."
fi
for assignee in ${assignees[@]+"${assignees[@]}"}; do
  gh issue edit "$open_issue" --add-assignee "$assignee" ||
    echo "::warning::Could not assign issue #$open_issue to $assignee. Check the repository variable UPDATE_ASSIGNEES."
done
