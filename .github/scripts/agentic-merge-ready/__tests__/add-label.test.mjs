/**
 * Run-level head guards for Agentic Merge Ready.
 *
 * Run:
 *   node --test .github/scripts/agentic-merge-ready/__tests__/add-label.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { run } from '../add-label.js';
import { GATE_CHECK_NAMES } from '../evaluate.js';

function makeCore() {
  return {
    notices: [],
    warnings: [],
    notice(message) {
      this.notices.push(message);
    },
    warning(message) {
      this.warnings.push(message);
    },
    info() {},
  };
}

function makeGithub(heads) {
  const calls = { addLabels: 0, removeLabels: 0, pullsGet: 0 };
  let pullIndex = 0;
  return {
    calls,
    github: {
      rest: {
        pulls: {
          get: async () => {
            const sha = heads[Math.min(pullIndex, heads.length - 1)];
            pullIndex += 1;
            return {
              data: {
                number: 7,
                state: 'open',
                draft: false,
                head: { sha },
                labels: [],
              },
            };
          },
          listCommits: async () => [],
        },
        checks: {
          listForRef: async () => ({
            data: {
              check_runs: GATE_CHECK_NAMES.map((name) => ({
                name,
                conclusion: 'success',
                status: 'completed',
                completed_at: '2026-01-01T00:00:00Z',
              })),
            },
          }),
        },
        actions: {
          listWorkflowRuns: async () => ({ data: { workflow_runs: [] } }),
        },
        issues: {
          createLabel: async () => ({}),
          addLabels: async () => {
            calls.addLabels += 1;
          },
          removeLabel: async () => {
            calls.removeLabels += 1;
          },
        },
      },
      graphql: async () => ({
        repository: {
          pullRequest: {
            reviewDecision: null,
            reviewThreads: { pageInfo: { hasNextPage: false }, nodes: [] },
          },
        },
      }),
      paginate: async () => [
        {
          sha: heads[0],
          commit: {
            author: { name: 'human' },
            committer: { name: 'human' },
          },
        },
      ],
    },
  };
}

const context = {
  repo: { owner: 'razorpay', repo: 'blade' },
  eventName: 'pull_request_review',
  payload: {
    action: 'submitted',
    pull_request: {
      number: 7,
      state: 'open',
      draft: false,
      head: { sha: 'oldsha' },
      labels: [],
    },
  },
};

test('add-label skips adding when the PR head moved before the write', async () => {
  const { github, calls } = makeGithub(['oldsha', 'newsha']);
  const core = makeCore();
  await run({ github, context, core });
  assert.equal(calls.addLabels, 0);
  assert.equal(core.warnings.length, 0);
  assert.match(core.notices.at(-1), /"skip": "head_changed"/);
});

test('add-label adds when the PR head is still current at write time', async () => {
  const { github, calls } = makeGithub(['same', 'same']);
  const payloadContext = {
    ...context,
    payload: {
      ...context.payload,
      pull_request: {
        ...context.payload.pull_request,
        head: { sha: 'same' },
      },
    },
  };
  const core = makeCore();
  await run({ github, context: payloadContext, core });
  assert.equal(calls.addLabels, 1);
  assert.equal(core.warnings.length, 0);
});
