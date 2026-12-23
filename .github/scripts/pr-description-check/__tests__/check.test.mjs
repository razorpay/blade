/**
 * Unit tests for the PR description check.
 *
 * Run with:
 *   node --test .github/scripts/pr-description-check/__tests__/check.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { findProblems } = require('../check.js');

const template = readFileSync(
  new URL('../../../pull_request_template.md', import.meta.url),
  'utf8',
);

const REPO = 'razorpay/blade';
const FILLED = '## Before / After\n\nNo visual change: only types changed.\n';

const makePullRequest = (overrides = {}) => ({
  title: 'fix(Button): correct padding',
  body: FILLED,
  user: { type: 'User' },
  head: { ref: 'fix/button', repo: { full_name: REPO } },
  base: { repo: { full_name: REPO } },
  ...overrides,
});
const makeForkPullRequest = (overrides = {}) =>
  makePullRequest({
    head: { ref: 'fix/button', repo: { full_name: 'someone/blade' } },
    ...overrides,
  });
const problemIds = (pullRequest) => findProblems(pullRequest).map(({ id }) => id);

test('fails when the description is null', () => {
  assert.deepEqual(problemIds(makePullRequest({ body: null })), ['before-after']);
});

test('fails when the section is missing', () => {
  assert.deepEqual(problemIds(makePullRequest({ body: '## Description\n\nHi' })), ['before-after']);
});

test('fails when the template is left untouched', () => {
  assert.deepEqual(problemIds(makePullRequest({ body: template })), ['before-after']);
});

test('fails on an untouched template with Windows line endings', () => {
  const body = template.replace(/\n/g, '\r\n');
  assert.deepEqual(problemIds(makePullRequest({ body })), ['before-after']);
});

test('fails when only the story name is filled in the table', () => {
  const body =
    '## Before / After\n\n| Story | Before | After |\n| --- | --- | --- |\n| Button |  |  |\n';
  assert.deepEqual(problemIds(makePullRequest({ body })), ['before-after']);
});

test('fails when only the story cell is filled, even with a link', () => {
  const body =
    '## Before / After\n\n| Story | Before | After |\n| --- | --- | --- |\n| [Button](https://x/story) |  |  |\n';
  assert.deepEqual(problemIds(makePullRequest({ body })), ['before-after']);
});

test('fails when a table without outer pipes has only a story name', () => {
  const body = '## Before / After\n\nStory | Before | After\n--- | --- | ---\nButton | |\n';
  assert.deepEqual(problemIds(makePullRequest({ body })), ['before-after']);
});

test('passes when a table without outer pipes has screenshots', () => {
  const body =
    '## Before / After\n\nBefore | After\n--- | ---\n![a](https://x/a.png) | ![b](https://x/b.png)\n';
  assert.deepEqual(problemIds(makePullRequest({ body })), []);
});

test('passes when the table has screenshots', () => {
  const body =
    '## Before / After\n\n| Story | Before | After |\n| --- | --- | --- |\n| Button | ![a](https://x/a.png) | ![b](https://x/b.png) |\n';
  assert.deepEqual(problemIds(makePullRequest({ body })), []);
});

test('passes with a no visual change reason', () => {
  assert.deepEqual(problemIds(makePullRequest()), []);
});

test('passes when screenshots sit under a sub-heading', () => {
  const body = '## Before / After\r\n\r\n### Light\r\n\r\n![a](https://x/a.png)\r\n';
  assert.deepEqual(problemIds(makePullRequest({ body })), []);
});

test('ignores content that belongs to the next section', () => {
  const body = '## Before / After\n\n## Additional Information\n\nLots of text';
  assert.deepEqual(problemIds(makePullRequest({ body })), ['before-after']);
});

test('fails when an outside fix links no issue', () => {
  assert.deepEqual(problemIds(makeForkPullRequest()), ['linked-issue']);
});

test('fails when the issue is only mentioned in a hidden comment', () => {
  const body = `<!-- Fixes #123 -->\n${FILLED}`;
  assert.deepEqual(problemIds(makeForkPullRequest({ body })), ['linked-issue']);
});

test('passes when an outside fix links an issue number', () => {
  assert.deepEqual(problemIds(makeForkPullRequest({ body: `Part of #4061.\n\n${FILLED}` })), []);
});

test('passes when an outside fix links an issue as razorpay/blade#number', () => {
  const body = `Fixes razorpay/blade#4061\n\n${FILLED}`;
  assert.deepEqual(problemIds(makeForkPullRequest({ body })), []);
});

test('passes when an outside fix links an issue URL', () => {
  const body = `Fixes https://github.com/razorpay/blade/issues/4061\n\n${FILLED}`;
  assert.deepEqual(problemIds(makeForkPullRequest({ body })), []);
});

test('does not need an issue for an outside docs change', () => {
  assert.deepEqual(problemIds(makeForkPullRequest({ title: 'docs: fix broken link' })), []);
});

test('does not need an issue for a Razorpay branch', () => {
  assert.deepEqual(problemIds(makePullRequest({ title: 'feat(Button): add color' })), []);
});

test('treats a PR whose fork was deleted as an outside PR', () => {
  assert.deepEqual(problemIds(makePullRequest({ head: { ref: 'fix/button', repo: null } })), [
    'linked-issue',
  ]);
});

['docs: a', 'test(Button): a', 'chore: a', 'ci: a', 'build(deps): a', 'fix(ci): a'].forEach(
  (title) => {
    test(`does not need Before / After for "${title}"`, () => {
      assert.deepEqual(problemIds(makePullRequest({ title, body: '' })), []);
    });
  },
);

test('still needs an issue for an outside fix(ci) change', () => {
  assert.deepEqual(problemIds(makeForkPullRequest({ title: 'fix(ci): a', body: '' })), [
    'linked-issue',
  ]);
});

test('skips bot PRs', () => {
  assert.deepEqual(problemIds(makePullRequest({ body: '', user: { type: 'Bot' } })), []);
});

test('skips release PRs opened by a person', () => {
  const head = { ref: 'changeset-release/master', repo: { full_name: REPO } };
  assert.deepEqual(problemIds(makePullRequest({ body: '', head })), []);
});

test('does not let a fork skip the check with a release branch name', () => {
  const head = { ref: 'changeset-release/master', repo: { full_name: 'someone/blade' } };
  assert.deepEqual(problemIds(makePullRequest({ body: '', head })), [
    'before-after',
    'linked-issue',
  ]);
});
