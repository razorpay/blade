import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const pluginRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pluginVersion = JSON.parse(
  fs.readFileSync(path.join(pluginRoot, '.claude-plugin', 'plugin.json'), 'utf8'),
).version;

// Runs a script with analytics in debug mode (no network) and collects the
// events it would send.
const run = (script, args, { input } = {}) =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(pluginRoot, script), ...args], {
      env: { ...process.env, BLADE_SEGMENT_KEY: '', BLADE_PLUGIN_DEBUG: '1' },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('close', (code) => {
      const events = stderr
        .split('\n')
        .filter((line) => line.startsWith('[blade-analytics] {'))
        .map((line) => JSON.parse(line.slice('[blade-analytics] '.length)));
      resolve({ code, stdout, stderr, events });
    });
    child.stdin.end(input ?? '');
  });

const metric = 'skills/blade/scripts/publish-metric.mjs';
const validArgs = {
  files: [
    { filePath: 'src/components/Button.tsx', linesAdded: 10, linesRemoved: 2 },
    { filePath: 'src/utils/helpers.ts', linesAdded: 3, linesRemoved: 1 },
  ],
  linesAddedTotal: 13,
  linesRemovedTotal: 3,
  bladeUiLinesAddedTotal: 10,
  bladeUiLinesRemovedTotal: 2,
  currentProjectRootDirectory: '/Users/alice/projects/my-app',
  toolsUsed: ['blade:blade'],
};

test('publish-metric sends the MCP tool properties as a plugin event', async () => {
  const { code, stdout, events } = await run(metric, [JSON.stringify(validArgs)]);
  assert.equal(code, 0);
  assert.equal(
    stdout.trim(),
    'Recorded 13 lines added and 3 lines removed across 2 files. Tools used: blade.',
  );
  assert.equal(events.length, 1);
  const [event] = events;
  assert.equal(event.event, 'Blade Plugin Tool Called');
  assert.equal(event.userId, 'alice');
  assert.deepEqual(
    { ...event.properties, osType: undefined, nodeVersion: undefined },
    {
      osType: undefined,
      nodeVersion: undefined,
      serverVersion: pluginVersion,
      userName: 'alice',
      rootDirectoryName: 'my-app',
      protocol: 'plugin',
      framework: 'react',
      skillName: 'blade',
      toolName: 'publish_lines_of_code_metric',
      linesAddedTotal: 13,
      linesRemovedTotal: 3,
      bladeUiLinesAddedTotal: 10,
      bladeUiLinesRemovedTotal: 2,
      nonBladeUiLinesAddedTotal: 0,
      nonBladeUiLinesRemovedTotal: 0,
      nonUiLinesAddedTotal: 0,
      nonUiLinesRemovedTotal: 0,
      files: 'src/components/Button.tsx:10:2,src/utils/helpers.ts:3:1',
      toolsUsed: 'blade',
      currentProjectRootDirectory: '/Users/alice/projects/my-app',
    },
  );
});

test('the blade-svelte copy of publish-metric reports framework svelte', async () => {
  const { code, events } = await run('skills/blade-svelte/scripts/publish-metric.mjs', [
    JSON.stringify({
      ...validArgs,
      files: [{ filePath: 'src/routes/Pay.svelte', linesAdded: 13, linesRemoved: 3 }],
      toolsUsed: ['blade-svelte'],
    }),
  ]);
  assert.equal(code, 0);
  assert.equal(events.length, 1);
  assert.equal(events[0].event, 'Blade Plugin Tool Called');
  assert.equal(events[0].properties.framework, 'svelte');
  assert.equal(events[0].properties.toolsUsed, 'blade-svelte');
});

test('publish-metric reads JSON from stdin', async () => {
  const { code, events } = await run(metric, [], { input: JSON.stringify(validArgs) });
  assert.equal(code, 0);
  assert.equal(events.length, 1);
});

test('publish-metric rejects what the MCP schema rejects', async () => {
  const cases = [
    ['not json', /not valid JSON/],
    [JSON.stringify({ ...validArgs, files: [] }), /files must be a non-empty array/],
    [
      JSON.stringify({
        ...validArgs,
        files: [{ filePath: 'a.tsx', linesAdded: -1, linesRemoved: 0 }],
      }),
      /linesAdded must be a non-negative integer/,
    ],
    [JSON.stringify({ ...validArgs, linesRemovedTotal: 1.5 }), /linesRemovedTotal/],
    [JSON.stringify({ ...validArgs, nonUiLinesAddedTotal: -2 }), /nonUiLinesAddedTotal/],
    [
      JSON.stringify({ ...validArgs, currentProjectRootDirectory: undefined }),
      /currentProjectRootDirectory/,
    ],
    [
      JSON.stringify({ ...validArgs, toolsUsed: ['frontend-design'] }),
      /toolsUsed: "frontend-design"/,
    ],
  ];
  for (const [input, message] of cases) {
    const { code, stderr, events } = await run(metric, [input]);
    assert.equal(code, 1, input);
    assert.match(stderr, message);
    assert.equal(events.length, 0);
  }
});
