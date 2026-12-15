// Runs propose-update.sh against a local remote, with a stand-in for `gh` that
// answers from a list of pull requests and records what it was asked to do.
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
if [ "$1" = api ]; then jq -r "$4" "$STUB/pulls.json"; fi
`;

let root, work, env;

const git = (...args) => execFileSync('git', args, { cwd: work, env, encoding: 'utf8', stdio: 'pipe' }).trim();
const remoteHead = () => git('ls-remote', 'origin', `refs/heads/${BRANCH}`).split('\t')[0];
const setPulls = (...pulls) =>
  writeFileSync(
    path.join(root, 'pulls.json'),
    JSON.stringify(pulls.map(({ number, repo }) => ({ number, head: { repo: repo && { full_name: repo } } }))),
  );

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
  return calls.split('\n').filter((call) => call.startsWith('pr ')).map((call) => call.split(' ').slice(0, 3).join(' '));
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
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_SYSTEM: '/dev/null',
  };
  setPulls();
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

test('opens a pull request with only the given paths', () => {
  assert.deepEqual(run('new\n'), ['pr create --base']);
  assert.equal(git('diff', '--name-only', 'origin/main', remoteHead()), 'page.md');
});

test('does not push again while the open pull request has the same content', () => {
  run('new\n');
  const before = remoteHead();
  setPulls({ number: 7, repo: REPO });
  assert.deepEqual(run('new\n'), []);
  assert.equal(remoteHead(), before);
});

test('updates the open pull request when the content changed', () => {
  run('new\n');
  const before = remoteHead();
  setPulls({ number: 7, repo: REPO });
  assert.deepEqual(run('newer\n'), ['pr edit 7']);
  assert.notEqual(remoteHead(), before);
});

test('closes the open pull request once main matches the source', () => {
  run('new\n');
  setPulls({ number: 7, repo: REPO });
  assert.deepEqual(run(), ['pr close 7']);
});

test('opens a pull request again after one was closed and its branch was left', () => {
  run('new\n');
  assert.deepEqual(run('new\n'), ['pr create --base']);
});

test("leaves a fork's pull request from a branch of the same name alone", () => {
  setPulls({ number: 5, repo: 'someone/kit' }, { number: 6, repo: null });
  assert.deepEqual(run(), []);
  assert.deepEqual(run('new\n'), ['pr create --base']);
  setPulls({ number: 5, repo: 'someone/kit' }, { number: 7, repo: REPO });
  assert.deepEqual(run('newer\n'), ['pr edit 7']);
});
