import fs from 'fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import chefVizInit from './chefVizInit.js';

const { files } = vi.hoisted(() => ({ files: new Map<string, string>() }));

vi.mock('fs', () => {
  const memoryFs = {
    appendFileSync: vi.fn((filePath: string, data: string) => {
      files.set(filePath, `${files.get(filePath) ?? ''}${data}`);
    }),
    existsSync: vi.fn((filePath: string) => files.has(filePath)),
    mkdirSync: vi.fn(),
    readFileSync: vi.fn((filePath: string) => files.get(filePath) ?? ''),
    writeFileSync: vi.fn((filePath: string, data: string) => {
      files.set(filePath, data);
    }),
  };
  return { default: memoryFs };
});

const projectRoot = '/project';
const configPath = '/project/vizstro.config.json';
const gitignorePath = '/project/.gitignore';
const VIZSTRO_BLOCK = [
  '# Vizstro',
  'vizstro/',
  'vizstro.visual.test.js',
  'vizstro.reporter.cjs',
  'playwright.config.vizstro.js',
  '',
].join('\n');

describe('chefVizInit', () => {
  beforeEach(() => {
    files.clear();
    vi.clearAllMocks();
  });

  it('writes the default config', async () => {
    await chefVizInit({ projectRoot });

    expect(JSON.parse(files.get(configPath) ?? '')).toEqual({
      baselineRef: 'main',
      bistroMode: true,
      report: { defaultCollapsed: false, groupByHierarchy: true },
      storybook: { indexPath: './storybook-static/index.json', port: 6006 },
    });
  });

  it('creates the baseline and test-results directories', async () => {
    await chefVizInit({ projectRoot });

    expect(fs.mkdirSync).toHaveBeenCalledWith(
      '/project/vizstro/baselines/vizstro.visual.test.js-snapshots',
      { recursive: true },
    );
    expect(fs.mkdirSync).toHaveBeenCalledWith('/project/vizstro/test-results', { recursive: true });
  });

  it('creates a .gitignore with the Vizstro block when none exists', async () => {
    await chefVizInit({ projectRoot });

    expect(files.get(gitignorePath)).toBe(VIZSTRO_BLOCK);
  });

  it('appends only missing entries to an existing .gitignore', async () => {
    files.set(gitignorePath, 'node_modules\nvizstro/\n');

    await chefVizInit({ projectRoot });

    expect(files.get(gitignorePath)).toBe(
      'node_modules\nvizstro/\n\n# Vizstro\nvizstro.visual.test.js\nvizstro.reporter.cjs\nplaywright.config.vizstro.js\n',
    );
  });

  it('does not duplicate .gitignore entries on re-run', async () => {
    files.set(gitignorePath, 'node_modules\n');
    await chefVizInit({ projectRoot });
    const afterFirstRun = files.get(gitignorePath);

    files.delete(configPath);
    await chefVizInit({ projectRoot });

    expect(files.get(gitignorePath)).toBe(afterFirstRun);
  });

  it('refuses to run when already initialized', async () => {
    files.set(configPath, '{}');

    await expect(chefVizInit({ projectRoot })).rejects.toThrow(/already initialized/);
    expect(files.has(gitignorePath)).toBe(false);
  });
});
