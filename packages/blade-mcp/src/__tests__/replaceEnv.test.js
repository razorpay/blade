import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { describe, it, expect } from 'vitest';
import { replaceInFileSync } from '../replaceEnv.js';

describe('replaceInFileSync', () => {
  it('writes values with quotes, backslashes and replacement patterns as plain string literals', () => {
    const value = `a'b"c\\d$&e$'f$$g\n`;
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'replace-env-'));
    const filePath = path.join(tmpDir, 'analyticsUtils.js');
    fs.writeFileSync(
      filePath,
      'const writeKey = process.env.BLADE_SEGMENT_KEY;\nprocess.stdout.write(writeKey);\n',
    );

    replaceInFileSync(filePath, [{ from: /process\.env\.BLADE_SEGMENT_KEY/g, value }]);

    // Running the rewritten file in a separate Node process proves it parses and prints the value unchanged.
    expect(execFileSync(process.execPath, [filePath], { encoding: 'utf8' })).toBe(value);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
