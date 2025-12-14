import fs from "fs";
import path from "path";
import type { VizstroConfig } from "@vizstro/shared/src/types";

const DEFAULT_CONFIG: VizstroConfig = {
  baselineDir: "./vizstro/baselines",
  testSources: {
    type: "storybook",
    port: 6006,
    indexPath: "./storybook-static/index.json",
  },
  parallelization: {
    workers: 3,
  },
  bistroMode: true,
  tier: "free",
  dependencyGraph: {
    enabled: true,
    gitRef: "main",
  },
};

/**
 * Initializes Vizstro in the project and sets up configuration files.
 * Chef Viz opens the kitchen and lays out all ingredients for the bistro.
 */
async function chefVizInit({
  projectRoot = process.cwd(),
}: {
  projectRoot?: string;
}): Promise<void> {
  const configPath = path.join(projectRoot, "vizstro.config.json");
  const baselineDir = path.join(projectRoot, DEFAULT_CONFIG.baselineDir);

  // Check if config already exists
  if (fs.existsSync(configPath)) {
    throw new Error(
      "Vizstro is already initialized. Config file exists at vizstro.config.json",
    );
  }

  // Create baseline directory
  if (!fs.existsSync(baselineDir)) {
    fs.mkdirSync(baselineDir, { recursive: true });
  }

  // Write default config
  fs.writeFileSync(
    configPath,
    JSON.stringify(DEFAULT_CONFIG, null, 2) + "\n",
    "utf8",
  );

  // Update .gitignore to exclude baselines
  const gitignorePath = path.join(projectRoot, ".gitignore");
  const gitignoreEntry = "\n# Vizstro baselines\nvizstro/baselines/\n";

  if (fs.existsSync(gitignorePath)) {
    const gitignoreContent = fs.readFileSync(gitignorePath, "utf8");
    if (!gitignoreContent.includes("vizstro/baselines/")) {
      fs.appendFileSync(gitignorePath, gitignoreEntry, "utf8");
    }
  } else {
    fs.writeFileSync(gitignorePath, gitignoreEntry, "utf8");
  }
}

export default chefVizInit;

