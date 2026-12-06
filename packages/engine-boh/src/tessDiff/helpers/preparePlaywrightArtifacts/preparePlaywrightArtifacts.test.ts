import fs from 'fs';
import { createRequire } from 'module';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import preparePlaywrightArtifacts from './preparePlaywrightArtifacts.js';

const require = createRequire(import.meta.url);

describe('preparePlaywrightArtifacts', () => {
  let projectRoot: string;

  beforeEach(() => {
    projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vizstro-artifacts-'));
    fs.writeFileSync(path.join(projectRoot, 'source.test.js'), '// spec');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.VIZSTRO_UPDATE;
    fs.rmSync(projectRoot, { force: true, recursive: true });
  });

  const emitOutcome = ({ result }: { result: object }) => {
    const { reporterFile } = preparePlaywrightArtifacts({
      baselineDir: 'vizstro/baselines',
      projectRoot,
      testFileSource: path.join(projectRoot, 'source.test.js'),
    });
    delete require.cache[reporterFile];
    const Reporter = require(reporterFile);
    const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);

    new Reporter().onTestEnd({ title: 'Button - Primary' }, { duration: 5, ...result });

    const line = String(write.mock.calls[0][0]);
    return JSON.parse(line.replace('@@VIZ_TEST@@', '')).outcome;
  };

  it('ships the injected classifier in the generated reporter', () => {
    const result = { attachments: [{ path: '/tmp/a-diff.png' }], status: 'failed' };

    expect(emitOutcome({ result })).toBe('changed');
  });

  it('reads update mode from the environment', () => {
    process.env.VIZSTRO_UPDATE = 'true';
    const result = { attachments: [{ path: '/tmp/a-diff.png' }], status: 'failed' };

    expect(emitOutcome({ result })).toBe('errored');
  });

  it('throws when the compiled spec is missing', () => {
    expect(() =>
      preparePlaywrightArtifacts({
        baselineDir: 'vizstro/baselines',
        projectRoot,
        testFileSource: path.join(projectRoot, 'missing.js'),
      }),
    ).toThrow(/Test file not found/);
  });
});
