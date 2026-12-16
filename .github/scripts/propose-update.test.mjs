// Runs propose-update.sh against a local remote, with a stand-in for `gh` that
// answers from lists of issues and pull requests and records what it was asked to do.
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

const MARKER = `<!-- propose-update: ${BRANCH} -->`;

const GH = `#!/usr/bin/env bash
jq -cn '$ARGS.positional' --args -- "$@" >> "$STUB/calls"
case "$1 $2" in
  "api repos/$GITHUB_REPOSITORY/issues"*) jq -r "$4" "$STUB/issues.json" ;;
  "api repos/$GITHUB_REPOSITORY/pulls"*) jq -r "$4" "$STUB/pulls.json" ;;
  "issue create") echo "https://github.com/$GITHUB_REPOSITORY/issues/12" ;;
esac
`;

let root, work, env;

const git = (...args) => execFileSync('git', args, { cwd: work, env, encoding: 'utf8', stdio: 'pipe' }).trim();
const remoteHead = () => git('ls-remote', 'origin', `refs/heads/${BRANCH}`).split('\t')[0];
const setPulls = (...pulls) =>
  writeFileSync(
    path.join(root, 'pulls.json'),
    JSON.stringify(pulls.map(({ number, repo }) => ({ number, head: { repo: repo && { full_name: repo } } }))),
  );

const setIssues = (...issues) => writeFileSync(path.join(root, 'issues.json'), JSON.stringify(issues));

/** Starts over from main with `text` appended to page.md, as each scheduled run does. */
function run(text) {
  git('switch', '--quiet', 'main');
  git('reset', '--quiet', '--hard', 'origin/main');
  if (text) appendFileSync(path.join(work, 'page.md'), text);
  writeFileSync(path.join(work, 'unrelated.txt'), 'not part of the update');
  rmSync(path.join(root, 'calls'), { force: true });

  const result = spawnSync(SCRIPT, [BRANCH, 'docs: update', path.join(root, 'body.md'), 'page.md'], {
    cwd: work,
    env,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  const calls = existsSync(path.join(root, 'calls')) ? readFileSync(path.join(root, 'calls'), 'utf8') : '';
  return calls.split('\n').filter(Boolean).map((call) => JSON.parse(call)).filter(([command]) => command !== 'api' && command !== 'auth');
}

/** The first words of each call: what was done, and to which issue. */
const summary = (calls) => calls.map((call) => call.slice(0, call[1] === 'create' ? 2 : 3).join(' '));

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'propose-update-'));
  work = path.join(root, 'work');
  mkdirSync(path.join(root, 'bin'));
  mkdirSync(work);
  writeFileSync(path.join(root, 'bin', 'gh'), GH, { mode: 0o755 });
  writeFileSync(path.join(root, 'body.md'), 'body (100% & more)');
  env = {
    ...process.env,
    PATH: `${path.join(root, 'bin')}${path.delimiter}${process.env.PATH}`,
    STUB: root,
    GITHUB_REPOSITORY: REPO,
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

test('pushes only the given paths and opens an issue', () => {
  assert.deepEqual(summary(run('new\n')), ['issue create', 'issue edit 12']);
  assert.equal(git('diff', '--name-only', 'origin/main', remoteHead()), 'page.md');
});

test('links to a pull request that closes the issue', () => {
  const edit = run('new\n').at(-1);
  const body = edit[edit.indexOf('--body') + 1];
  const url = new URL(body.match(/\]\((https:[^)]+)\)/)[1]);
  assert.equal(url.pathname, `/${REPO}/compare/main...${BRANCH}`);
  assert.equal(url.searchParams.get('quick_pull'), '1');
  assert.equal(url.searchParams.get('title'), 'docs: update');
  assert.equal(url.searchParams.get('body'), 'body (100% & more)\n\nCloses #12');
  assert.ok(body.includes(MARKER));
});

test('does not push again or open a second issue while the content is the same', () => {
  run('new\n');
  const before = remoteHead();
  setIssues({ number: 7, body: MARKER });
  assert.deepEqual(summary(run('new\n')), ['issue edit 7']);
  assert.equal(remoteHead(), before);
});

test('updates the branch when the content changed', () => {
  run('new\n');
  const before = remoteHead();
  setIssues({ number: 7, body: MARKER });
  assert.deepEqual(summary(run('newer\n')), ['issue edit 7']);
  assert.notEqual(remoteHead(), before);
});

test('leaves the branch alone while its pull request is open', () => {
  run('new\n');
  const before = remoteHead();
  setPulls({ number: 8, repo: REPO });
  assert.deepEqual(run('newer\n'), []);
  assert.equal(remoteHead(), before);
});

test('closes the issue once main matches the source', () => {
  setIssues({ number: 7, body: MARKER });
  assert.deepEqual(summary(run()), ['issue close 7']);
});

test('ignores other issues, pull requests and a fork with a branch of the same name', () => {
  setIssues({ number: 3, body: null }, { number: 4, body: 'other' }, { number: 5, body: MARKER, pull_request: {} });
  setPulls({ number: 5, repo: 'someone/kit' }, { number: 6, repo: null });
  assert.deepEqual(run(), []);
  assert.deepEqual(summary(run('new\n')), ['issue create', 'issue edit 12']);
});
