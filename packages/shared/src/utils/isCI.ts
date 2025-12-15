/**
 * Detects if the current environment is a CI/CD environment.
 * Checks for common CI environment variables.
 */
function isCI(): boolean {
  return Boolean(
    process.env.CI ||
    process.env.CONTINUOUS_INTEGRATION ||
    process.env.GITHUB_ACTIONS ||
    process.env.GITLAB_CI ||
    process.env.CIRCLECI ||
    process.env.JENKINS ||
    process.env.TRAVIS ||
    process.env.BUILDKITE ||
    process.env.TEAMCITY ||
    process.env.BAMBOO ||
    process.env.GO_PIPELINE_NAME ||
    process.env.AZURE_PIPELINES,
  );
}

export default isCI;
