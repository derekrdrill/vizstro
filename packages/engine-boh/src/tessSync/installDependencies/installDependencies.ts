import { execSync } from "child_process";

/**
 * Installs dependencies in the temp tree.
 */
async function installDependencies({
  tmpDir,
}: {
  tmpDir: string;
}): Promise<void> {
  console.log("[vizstro-baseline] Installing dependencies in temp tree");

  execSync("yarn install --frozen-lockfile --non-interactive", {
    cwd: tmpDir,
    stdio: "inherit",
  });
}

export default installDependencies;

