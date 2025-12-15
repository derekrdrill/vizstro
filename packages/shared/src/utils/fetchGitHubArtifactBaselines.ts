import { execSync } from 'child_process';
import fs from 'fs';
import { tmpdir } from 'os';
import path from 'path';

/**
 * Fetches baselines from GitHub Actions artifacts.
 * Uses GitHub CLI (gh) to download artifact.
 * Returns path to temp directory containing extracted baselines.
 */
async function fetchGitHubArtifactBaselines({
  artifactName,
  projectRoot = process.cwd(),
  workflowRunId,
}: {
  artifactName: string;
  projectRoot?: string;
  workflowRunId?: string;
}): Promise<string> {
  // Check for GitHub token
  const githubToken = process.env.GITHUB_TOKEN;
  if (!githubToken) {
    throw new Error(
      `❌ GITHUB_TOKEN environment variable is required for GitHub artifacts baseline source.\n\n` +
        `Set it in your CI environment:\n` +
        `  GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}\n\n` +
        `Or use a personal access token with read permissions.`,
    );
  }

  // Check if gh CLI is available
  try {
    execSync('gh --version', { stdio: 'ignore' });
  } catch {
    throw new Error(
      `❌ GitHub CLI (gh) is required for GitHub artifacts baseline source.\n\n` +
        `Install it in your CI environment or use a different baseline source.`,
    );
  }

  // Create temp directory for extracted baselines
  const tempDir = fs.mkdtempSync(path.join(tmpdir(), 'vizstro-ci-baselines-'));
  const extractedDir = path.join(tempDir, 'extracted');

  try {
    // Authenticate with GitHub
    execSync(`echo "${githubToken}" | gh auth login --with-token`, {
      stdio: 'pipe',
    });

    // Get repository info from git
    const repoInfo = getRepoInfo({ projectRoot });
    if (!repoInfo) {
      throw new Error('Could not determine GitHub repository. Ensure you are in a git repository.');
    }

    // Download artifact
    const runIdArg = workflowRunId ? `--run-id ${workflowRunId}` : '';
    execSync(
      `gh run download ${runIdArg} --name "${artifactName}" --dir "${extractedDir}" --repo "${repoInfo.owner}/${repoInfo.repo}"`,
      {
        cwd: projectRoot,
        stdio: 'inherit',
      },
    );

    // Check if artifact was downloaded
    const hasArtifact = fs.existsSync(extractedDir) && fs.readdirSync(extractedDir).length > 0;
    if (!hasArtifact) {
      throw new Error(
        `❌ Artifact "${artifactName}" not found.\n\n` +
          `Ensure:\n` +
          `1. The artifact was uploaded in a previous workflow run\n` +
          `2. The artifact name matches: ${artifactName}\n` +
          `3. The workflow run ID is correct (if specified)`,
      );
    }

    // Find baseline directory in extracted artifact
    const baselineDir = findBaselineDir({ extractedDir });
    if (!baselineDir) {
      throw new Error(
        `❌ Baseline directory not found in artifact "${artifactName}".\n\n` +
          `Expected structure: artifact/baselines/*.png or artifact/vizstro/baselines/*.png`,
      );
    }

    return baselineDir;
  } catch (error) {
    // Cleanup on error
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { force: true, recursive: true });
    }
    throw error;
  }
}

/**
 * Gets GitHub repository owner and name from git remote.
 */
function getRepoInfo({
  projectRoot,
}: {
  projectRoot: string;
}): { owner: string; repo: string } | null {
  try {
    const remoteUrl = execSync('git config --get remote.origin.url', {
      cwd: projectRoot,
      encoding: 'utf8',
    }).trim();

    // Handle both SSH and HTTPS URLs
    // SSH: git@github.com:owner/repo.git
    // HTTPS: https://github.com/owner/repo.git
    const sshMatch = remoteUrl.match(/git@github\.com:(.+)\/(.+)\.git/);
    const httpsMatch = remoteUrl.match(/https:\/\/github\.com\/(.+)\/(.+)\.git/);

    if (sshMatch) {
      return { owner: sshMatch[1], repo: sshMatch[2] };
    }

    if (httpsMatch) {
      return { owner: httpsMatch[1], repo: httpsMatch[2] };
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Finds the baseline directory in extracted artifact.
 * Looks for common baseline directory structures.
 */
function findBaselineDir({ extractedDir }: { extractedDir: string }): string | null {
  const possiblePaths = [
    path.join(extractedDir, 'baselines'),
    path.join(extractedDir, 'vizstro', 'baselines'),
    path.join(extractedDir, 'vizstro-baselines'),
    extractedDir, // Artifact might be the baselines directory itself
  ];

  for (const possiblePath of possiblePaths) {
    if (fs.existsSync(possiblePath)) {
      const files = fs.readdirSync(possiblePath);
      const hasPngFiles = files.some(file => file.endsWith('.png'));
      if (hasPngFiles) {
        return possiblePath;
      }
    }
  }

  return null;
}

export default fetchGitHubArtifactBaselines;
