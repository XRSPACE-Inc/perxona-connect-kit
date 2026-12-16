// Runs propose-update.sh against a local remote, with a stand-in for `gh` that
// answers from lists of pull requests and issues and records what it was asked to do.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./propose-update.sh', import.meta.url));
const REPO = 'owner/kit';
const BRANCH = 'automation/docs';

const GH = `#!/usr/bin/env bash
printf '%s\\n' "$*" >> "$STUB/calls"
if [ -n "$FAIL" ] && [[ "$*" == *"$FAIL"* ]]; then exit 1; fi
case "$1 $2" in
  'api '*/pulls*) jq -r "$4" "$STUB/pulls.json" ;;
  'api '*/issues*) jq -r "$4" "$STUB/issues.json" ;;
  'issue edit') if [ "$4" = --title ]; then printf '%s' "$*" > "$STUB/issue"; fi ;;
  'issue create') echo "https://github.com/$GITHUB_REPOSITORY/issues/12" ;;
esac
`;

let root, work, env, output;

const git = (...args) => execFileSync('git', args, { cwd: work, env, encoding: 'utf8', stdio: 'pipe' }).trim();
const remoteHead = () => git('ls-remote', 'origin', `refs/heads/${BRANCH}`).split('\t')[0];
const setPulls = (...pulls) =>
  writeFileSync(
    path.join(root, 'pulls.json'),
    JSON.stringify(pulls.map(({ number, repo }) => ({ number, head: { repo: repo && { full_name: repo } } }))),
  );
const setIssues = (...issues) =>
  writeFileSync(
    path.join(root, 'issues.json'),
    JSON.stringify(issues.map((issue) => ({ user: { login: 'github-actions[bot]' }, ...issue }))),
  );
const writtenIssue = () => readFileSync(path.join(root, 'issue'), 'utf8');
const linkIn = (issue) => new URL(issue.match(/\((https:[^)]+)\)/)[1]);
const MARKED = `text\n\n<!-- ${BRANCH} -->`;

/**
 * Starts over from main with `text` appended to page.md, as each scheduled run
 * does. `gh` fails on a call that contains `fail`.
 */
function run(text, { fail = '' } = {}) {
  git('switch', '--quiet', 'main');
  git('reset', '--quiet', '--hard', 'origin/main');
  if (text) appendFileSync(path.join(work, 'page.md'), text);
  writeFileSync(path.join(work, 'unrelated.txt'), 'not part of the update');
  rmSync(path.join(root, 'calls'), { force: true });

  const result = spawnSync(SCRIPT, [BRANCH, 'docs: update', path.join(root, 'body.md'), 'page.md'], {
    cwd: work,
    env: { ...env, FAIL: fail },
    encoding: 'utf8',
  });
  output = result.stdout;
  assert.equal(result.status === 0, !fail || fail.startsWith('--add-assignee'), result.stderr);
  const calls = existsSync(path.join(root, 'calls')) ? readFileSync(path.join(root, 'calls'), 'utf8') : '';
  return calls.split('\n').filter((call) => /^(pr|issue) /.test(call)).map((call) => call.split(' ').slice(0, call.includes('--add-assignee') ? 5 : 3).join(' '));
}

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'propose-update-'));
  work = path.join(root, 'work');
  mkdirSync(path.join(root, 'bin'));
  mkdirSync(work);
  writeFileSync(path.join(root, 'bin', 'gh'), GH, { mode: 0o755 });
  writeFileSync(path.join(root, 'body.md'), 'body');
  env = {
    ...process.env,
    PATH: `${path.join(root, 'bin')}${path.delimiter}${process.env.PATH}`,
    STUB: root,
    GITHUB_REPOSITORY: REPO,
    ASSIGNEES: 'someone',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_SYSTEM: '/dev/null',
  };
  setPulls();
  setIssues();
  git('init', '--quiet', '--bare', path.join(root, 'origin.git'));
  git('init', '--quiet', '--initial-branch=main');
  git('remote', 'add', 'origin', path.join(root, 'origin.git'));
  writeFileSync(path.join(work, 'page.md'), 'page\n');
  git('add', 'page.md');
  git('-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '--quiet', '-m', 'first');
  git('push', '--quiet', '--set-upstream', 'origin', 'main');
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

test('opens nothing without a change', () => {
  assert.deepEqual(run(), []);
  assert.equal(remoteHead(), '');
});

const PROPOSED = ['issue create --title', 'issue edit 12', 'issue edit 12 --add-assignee someone'];

test('pushes only the given paths, opens an issue and assigns it', () => {
  assert.deepEqual(run('new\n'), PROPOSED);
  assert.equal(git('diff', '--name-only', 'origin/main', remoteHead()), 'page.md');
});

test('links to a prefilled pull request, names the commit and marks the issue as its own', () => {
  writeFileSync(path.join(root, 'body.md'), 'Reads `a` & b\n');
  run('new\n');
  const link = linkIn(writtenIssue());
  assert.equal(link.pathname, `/${REPO}/compare/main...${BRANCH}`);
  assert.equal(link.searchParams.get('title'), 'docs: update');
  assert.equal(link.searchParams.get('body'), 'Reads `a` & b\n\nCloses #12');
  assert.ok(writtenIssue().includes(`<!-- ${BRANCH} -->`));
  assert.ok(writtenIssue().includes(remoteHead()));
});

test('assigns the others when one account cannot be assigned', () => {
  env.ASSIGNEES = 'gone, someone';
  assert.deepEqual(run('new\n', { fail: '--add-assignee gone' }), [
    ...PROPOSED.slice(0, 2),
    'issue edit 12 --add-assignee gone',
    PROPOSED[2],
  ]);
  assert.match(output, /::warning::Could not assign issue #12 to gone/);
  assert.doesNotMatch(output, /to someone/);
});

test('keeps the issue and its link when there is nobody to assign', () => {
  env.ASSIGNEES = '';
  assert.deepEqual(run('newer\n'), PROPOSED.slice(0, 2));
  assert.match(output, /::warning::Issue #12 has no assignee/);
});

test('recovers on the next run when the issue could not be created or given its link', () => {
  assert.deepEqual(run('new\n', { fail: 'issue create' }), PROPOSED.slice(0, 1));
  assert.deepEqual(run('new\n', { fail: 'issue edit' }), PROPOSED.slice(0, 2));
  setIssues({ number: 8, body: MARKED });
  assert.deepEqual(run('new\n'), ['issue edit 8', 'issue edit 8 --add-assignee someone']);
});

test('leaves an open pull request and its branch alone, and warns when it is behind', () => {
  run('new\n');
  const before = remoteHead();
  setPulls({ number: 7, repo: REPO });
  assert.deepEqual(run('new\n'), []);
  assert.doesNotMatch(output, /::warning::/);
  assert.deepEqual(run('newer\n'), []);
  assert.match(output, /::warning::Pull request #7 is open/);
  assert.equal(remoteHead(), before);
});

test('does nothing when the issue already proposes the same change', () => {
  run('new\n');
  const before = remoteHead();
  setIssues({ number: 12, body: writtenIssue() });
  assert.deepEqual(run('new\n'), []);
  assert.equal(remoteHead(), before);
});

test('pushes the same change again once main has moved', () => {
  run('new\n');
  setIssues({ number: 12, body: writtenIssue() });
  git('switch', '--quiet', 'main');
  git('-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '--quiet', '--allow-empty', '-m', 'moved');
  git('push', '--quiet', 'origin', 'main');
  assert.deepEqual(run('new\n'), PROPOSED.slice(1));
  assert.equal(git('rev-parse', `${remoteHead()}^`), git('rev-parse', 'origin/main'));
});

test('updates the open issue instead of opening another', () => {
  setIssues({ number: 3, body: 'unrelated' }, { number: 4, body: null }, { number: 8, body: MARKED });
  assert.deepEqual(run('new\n'), ['issue edit 8', 'issue edit 8 --add-assignee someone']);
  assert.equal(linkIn(writtenIssue()).searchParams.get('body'), 'body\n\nCloses #8');
});

test("ignores a marker in someone else's issue or in a pull request", () => {
  setIssues({ number: 5, body: MARKED, user: { login: 'someone' } }, { number: 6, body: MARKED, pull_request: {} });
  assert.deepEqual(run(), []);
  assert.deepEqual(run('new\n'), PROPOSED);
});

test('closes the open pull request and the open issue once main matches the source', () => {
  run('new\n');
  setPulls({ number: 7, repo: REPO });
  setIssues({ number: 8, body: MARKED });
  assert.deepEqual(run(), ['pr close 7', 'issue close 8']);
});

test("leaves a fork's pull request from a branch of the same name alone", () => {
  setPulls({ number: 5, repo: 'someone/kit' }, { number: 6, repo: null });
  assert.deepEqual(run(), []);
  assert.deepEqual(run('new\n'), PROPOSED);
  setPulls({ number: 5, repo: 'someone/kit' }, { number: 7, repo: REPO });
  assert.deepEqual(run('newer\n'), []);
});
