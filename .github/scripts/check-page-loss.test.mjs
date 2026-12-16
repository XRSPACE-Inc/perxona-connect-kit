import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./check-page-loss.sh', import.meta.url));
let work;

const write = (name, size) => writeFileSync(path.join(work, name), 'x'.repeat(size));
const check = () => spawnSync(SCRIPT, ['.'], { cwd: work, encoding: 'utf8' });

beforeEach(() => {
  work = mkdtempSync(path.join(tmpdir(), 'check-page-loss-'));
  const git = (...args) => execFileSync('git', args, { cwd: work, stdio: 'pipe' });
  git('init', '--quiet');
  write('a.md', 100);
  write('b.md', 100);
  git('add', '.');
  git('-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'first');
});

afterEach(() => rmSync(work, { recursive: true, force: true }));

test('accepts new pages and ordinary edits', () => {
  write('a.md', 50);
  write('b.md', 300);
  write('c.md', 1);
  assert.equal(check().status, 0);
});

test('fails when a page was deleted', () => {
  rmSync(path.join(work, 'a.md'));
  const result = check();
  assert.equal(result.status, 1);
  assert.match(result.stdout, /a\.md went from 100 to 0 bytes/);
});

test('fails when a page lost more than half its text', () => {
  write('b.md', 49);
  const result = check();
  assert.equal(result.status, 1);
  assert.match(result.stdout, /b\.md went from 100 to 49 bytes/);
  assert.doesNotMatch(result.stdout, /a\.md/);
});
