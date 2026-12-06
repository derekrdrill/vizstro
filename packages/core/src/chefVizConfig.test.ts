import fs from 'fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getBistroMode, getReportConfig, readConfig } from './chefVizConfig.js';

vi.mock('fs');

const projectRoot = '/project';
const baseConfig = { storybook: { indexPath: './storybook-static/index.json', port: 6006 } };

const mockConfigFile = ({ contents }: { contents: string | null }) => {
  vi.mocked(fs.existsSync).mockReturnValue(contents !== null);
  vi.mocked(fs.readFileSync).mockReturnValue(contents ?? '');
};

describe('readConfig', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns the parsed config', () => {
    mockConfigFile({ contents: JSON.stringify({ ...baseConfig, baselineRef: 'develop' }) });

    expect(readConfig({ projectRoot })).toEqual({ ...baseConfig, baselineRef: 'develop' });
    expect(fs.readFileSync).toHaveBeenCalledWith('/project/vizstro.config.json', 'utf8');
  });

  it('throws when the config file is missing', () => {
    mockConfigFile({ contents: null });

    expect(() => readConfig({ projectRoot })).toThrow(/Run 'viz init'/);
  });

  it('throws a readable error for invalid JSON', () => {
    mockConfigFile({ contents: '{ nope' });

    expect(() => readConfig({ projectRoot })).toThrow(/Invalid JSON in vizstro.config.json/);
  });

  it('requires storybook.port and storybook.indexPath', () => {
    mockConfigFile({ contents: JSON.stringify({ storybook: { port: 6006 } }) });

    expect(() => readConfig({ projectRoot })).toThrow(/storybook.port and storybook.indexPath/);
  });
});

describe('getBistroMode', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('defaults to true when the config is missing or omits the flag', () => {
    mockConfigFile({ contents: null });
    expect(getBistroMode({ projectRoot })).toBe(true);

    mockConfigFile({ contents: JSON.stringify(baseConfig) });
    expect(getBistroMode({ projectRoot })).toBe(true);
  });

  it('respects an explicit false', () => {
    mockConfigFile({ contents: JSON.stringify({ ...baseConfig, bistroMode: false }) });

    expect(getBistroMode({ projectRoot })).toBe(false);
  });
});

describe('getReportConfig', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('returns defaults without a config file', () => {
    mockConfigFile({ contents: null });

    expect(getReportConfig({ projectRoot })).toEqual({
      defaultCollapsed: false,
      groupByHierarchy: true,
    });
  });

  it('merges user report preferences over defaults', () => {
    mockConfigFile({
      contents: JSON.stringify({ ...baseConfig, report: { defaultCollapsed: true } }),
    });

    expect(getReportConfig({ projectRoot })).toEqual({
      defaultCollapsed: true,
      groupByHierarchy: true,
    });
  });
});
