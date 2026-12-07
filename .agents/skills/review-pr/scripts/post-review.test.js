const { test } = require('node:test');
const assert = require('node:assert');
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SCRIPT = path.join(__dirname, 'post-review.js');

test('restores a branch whose name contains shell metacharacters without running it', (context) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'post-review-test-'));
  context.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
  const repoDir = path.join(tmpDir, 'repo');
  const binDir = path.join(tmpDir, 'bin');
  fs.mkdirSync(repoDir);
  fs.mkdirSync(binDir);

  // Stub gh so the script stops after the screenshot archive step instead of calling GitHub.
  fs.writeFileSync(path.join(binDir, 'gh'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });

  // Isolate from the host's git config (signing, hooks, default branch).
  const env = {
    ...process.env,
    PATH: `${binDir}${path.delimiter}${process.env.PATH}`,
    GIT_CONFIG_GLOBAL: os.devNull,
    GIT_CONFIG_NOSYSTEM: '1',
  };
  const git = (...gitArgs) => execFileSync('git', gitArgs, { cwd: repoDir, env, stdio: 'pipe' });

  git('init', '-q');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'test');
  fs.writeFileSync(path.join(repoDir, 'file.txt'), 'x');
  git('add', 'file.txt');
  git('commit', '-qm', 'init');

  const branchName = 'feat/x$(echo>injected)';
  git('checkout', '-qb', branchName);

  const screenshotPath = path.join(tmpDir, 'shot.png');
  fs.writeFileSync(screenshotPath, 'png');
  const reviewPath = path.join(tmpDir, 'review.json');
  fs.writeFileSync(
    reviewPath,
    JSON.stringify({
      'overview-comment': {
        'ui-review': {
          statuses: [{ name: 'check', state: 'SUCCESS', screenshot_path: screenshotPath }],
        },
      },
    }),
  );

  spawnSync(process.execPath, [SCRIPT, reviewPath, '1'], { cwd: repoDir, env });

  // Proves the archive step ran, so the branch restore below is the code under test.
  git('rev-parse', '--verify', 'refs/heads/__ci_artifacts');
  assert.strictEqual(fs.existsSync(path.join(repoDir, 'injected')), false);
  assert.strictEqual(git('rev-parse', '--abbrev-ref', 'HEAD').toString().trim(), branchName);
});

test('rejects a PR number that is not a positive integer', () => {
  const result = spawnSync(process.execPath, [SCRIPT, os.devNull, '1;true'], { encoding: 'utf8' });
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /expected a positive integer/);
});
