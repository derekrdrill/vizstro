import { execSync } from "child_process";
import simpleGit from "simple-git";

/**
 * Validates prerequisites are met and checks git reference status.
 */
async function validatePrereqs({
  projectRoot,
  baselineRef,
  skipStatusCheck,
  git,
}: {
  projectRoot: string;
  baselineRef: string;
  skipStatusCheck: boolean;
  git: ReturnType<typeof simpleGit>;
}): Promise<void> {
  const hasRequiredCommands = checkRequiredCommands();
  if (!hasRequiredCommands) {
    throw new Error("Missing required commands");
  }

  const refExists = await checkRefExists({ git, baselineRef });
  if (!refExists) {
    throw new Error(`Ref ${baselineRef} not found.`);
  }

  if (!skipStatusCheck) {
    await checkRefStatus({ git, baselineRef });
  }
}

/**
 * Checks if all required commands are available.
 */
function checkRequiredCommands(): boolean {
  const requiredCommands = ["git", "yarn", "npx", "lsof"];
  const allCommandsAvailable = requiredCommands.every((cmd) => {
    try {
      execSync(`command -v ${cmd}`, { stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  });

  return allCommandsAvailable;
}

/**
 * Checks if the git reference exists.
 */
async function checkRefExists({
  git,
  baselineRef,
}: {
  git: ReturnType<typeof simpleGit>;
  baselineRef: string;
}): Promise<boolean> {
  try {
    await git.show([baselineRef]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Checks if local ref is behind origin and warns if so.
 */
async function checkRefStatus({
  git,
  baselineRef,
}: {
  git: ReturnType<typeof simpleGit>;
  baselineRef: string;
}): Promise<void> {
  try {
    const originRef = `origin/${baselineRef}`;
    const localCommit = await git.revparse([baselineRef]);
    const originCommit = await git.revparse([originRef]);

    const isBehind = localCommit !== originCommit;
    if (!isBehind) {
      return;
    }

    const behindCount = await git.raw([
      "rev-list",
      "--count",
      `${baselineRef}..${originRef}`,
    ]);
    const commitCount = parseInt(behindCount.trim());

    const shouldWarn = commitCount > 0;
    if (shouldWarn) {
      console.warn(
        `[vizstro-baseline][warn] Local ${baselineRef} is behind ${originRef} by ${commitCount} commit(s); exporting local state.`,
      );
    }
  } catch {
    console.warn(
      `[vizstro-baseline][warn] origin/${baselineRef} not found; skipping freshness check.`,
    );
  }
}

export default validatePrereqs;

