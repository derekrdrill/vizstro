import fs from 'fs';
import path from 'path';
import type { VizstroConfig, VizstroReportConfig } from '@vizstro/shared/dist/types.js';

type ResolvedReportConfig = Required<VizstroReportConfig>;

const DEFAULT_REPORT_CONFIG: ResolvedReportConfig = {
  defaultCollapsed: false,
  groupByHierarchy: true,
};

/**
 * Reads the Vizstro configuration file.
 */
function readConfig({ projectRoot = process.cwd() }: { projectRoot?: string }): VizstroConfig {
  const configPath = path.join(projectRoot, 'vizstro.config.json');

  if (!fs.existsSync(configPath)) {
    throw new Error("Vizstro config not found. Run 'viz init' to initialize the project.");
  }

  try {
    const configContent = fs.readFileSync(configPath, 'utf8');
    const config = JSON.parse(configContent) as VizstroConfig;

    if (!config.storybook?.port || !config.storybook?.indexPath) {
      throw new Error(
        'Invalid config: storybook.port and storybook.indexPath are required in vizstro.config.json',
      );
    }

    return config;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Invalid JSON in vizstro.config.json: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Gets bistro mode setting.
 */
function getBistroMode({ projectRoot = process.cwd() }: { projectRoot?: string }): boolean {
  try {
    const config = readConfig({ projectRoot });
    return config.bistroMode ?? true;
  } catch {
    return true; // Default to true
  }
}

/**
 * Resolves Diffany report preferences, filling in defaults for any omitted keys
 * so the report always receives a complete config.
 */
function getReportConfig({
  projectRoot = process.cwd(),
}: {
  projectRoot?: string;
}): ResolvedReportConfig {
  try {
    const config = readConfig({ projectRoot });
    return { ...DEFAULT_REPORT_CONFIG, ...config.report };
  } catch {
    return { ...DEFAULT_REPORT_CONFIG };
  }
}

export { getBistroMode, getReportConfig, readConfig };
export type { ResolvedReportConfig };
