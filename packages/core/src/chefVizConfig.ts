import fs from "fs";
import path from "path";
import type { VizstroConfig } from "@vizstro/shared/src/types";

/**
 * Reads and validates the Vizstro configuration file.
 */
function readConfig({
  projectRoot = process.cwd(),
}: {
  projectRoot?: string;
}): VizstroConfig {
  const configPath = path.join(projectRoot, "vizstro.config.json");

  if (!fs.existsSync(configPath)) {
    throw new Error(
      "Vizstro config not found. Run 'vizstro init' to initialize the project.",
    );
  }

  try {
    const configContent = fs.readFileSync(configPath, "utf8");
    const config = JSON.parse(configContent) as VizstroConfig;

    // Validate required fields
    if (!config.baselineDir || !config.testSources || !config.parallelization) {
      throw new Error("Invalid config: missing required fields");
    }

    // Validate tier limits (free tier: max 3 workers)
    if (config.tier === "free" && config.parallelization.workers > 3) {
      throw new Error(
        "Free tier allows maximum 3 workers. Upgrade to Pro for more.",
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
 * Updates the Vizstro configuration file.
 * Chef Viz adjusts the kitchen layout and operational standards.
 */
function updateConfig({
  updates,
  projectRoot = process.cwd(),
}: {
  updates: Partial<VizstroConfig>;
  projectRoot?: string;
}): VizstroConfig {
  const config = readConfig({ projectRoot });
  const configPath = path.join(projectRoot, "vizstro.config.json");

  // Merge updates
  const updatedConfig: VizstroConfig = {
    ...config,
    ...updates,
    testSources: { ...config.testSources, ...updates.testSources },
    parallelization: {
      ...config.parallelization,
      ...updates.parallelization,
    },
    dependencyGraph: {
      ...config.dependencyGraph,
      ...updates.dependencyGraph,
    },
  };

  // Validate tier limits after update
  if (updatedConfig.tier === "free" && updatedConfig.parallelization.workers > 3) {
    throw new Error(
      "Free tier allows maximum 3 workers. Upgrade to Pro for more.",
    );
  }

  // Write updated config
  fs.writeFileSync(
    configPath,
    JSON.stringify(updatedConfig, null, 2) + "\n",
    "utf8",
  );

  return updatedConfig;
}

export { readConfig, updateConfig };

