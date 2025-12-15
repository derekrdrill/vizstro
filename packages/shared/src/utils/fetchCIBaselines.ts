import type { BaselineSource } from '../types.js';
import fetchGitHubArtifactBaselines from './fetchGitHubArtifactBaselines.js';

/**
 * Fetches baselines from CI source (GitHub artifacts, S3, or Vizstro Cloud).
 * Returns path to temp directory containing extracted baselines.
 */
async function fetchCIBaselines({
  projectRoot = process.cwd(),
  source,
}: {
  projectRoot?: string;
  source: BaselineSource;
}): Promise<string> {
  switch (source.type) {
    case 'github-artifacts':
      return fetchGitHubArtifactBaselines({
        artifactName: source.artifactName || 'vizstro-baselines',
        projectRoot,
        workflowRunId: source.workflowRunId,
      });

    case 's3':
      // TODO: Implement S3 baseline fetching
      throw new Error('S3 baseline source is not yet implemented. Use GitHub artifacts for now.');

    case 'vizstro-cloud':
      // TODO: Implement Vizstro Cloud baseline fetching
      throw new Error(
        'Vizstro Cloud baseline source is not yet implemented. Use GitHub artifacts for now.',
      );

    default:
      throw new Error(`Unknown baseline source type: ${(source as BaselineSource).type}`);
  }
}

export default fetchCIBaselines;
