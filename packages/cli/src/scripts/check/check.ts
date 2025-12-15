import { getBistroMode, readConfig } from '@vizstro/core/dist/chefVizConfig.js';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';
import getValidatedBaselineGitStatus from '@vizstro/shared/dist/utils/getValidatedBaselineGitStatus.js';
import isCI from '@vizstro/shared/dist/utils/isCI.js';

/**
 * Validate project configuration and baseline integrity.
 * Sous Tess ensures everything is in order before service begins.
 */
async function check(): Promise<void> {
  const finalBistroMode = getBistroMode({});
  const inCI = isCI();

  try {
    console.log(
      bistroFormatter.start({
        bistroMode: finalBistroMode,
        character: 'tess',
        message: 'Validating Vizstro configuration and baseline integrity...',
      }),
    );

    // Read config
    const config = readConfig({});

    // Validate baseline git status
    console.log(
      bistroFormatter.middle({
        bistroMode: finalBistroMode,
        emoji: '🔍',
        message: 'Checking baseline git status...',
      }),
    );

    const gitStatus = await getValidatedBaselineGitStatus({
      baselineDir: config.baselineDir,
    });

    if (gitStatus.isTracked) {
      console.warn(
        bistroFormatter.info({
          bistroMode: finalBistroMode,
          message: gitStatus.message,
        }),
      );
      // Always allow continuation - defensive validation, not restrictive
    } else {
      console.log(
        bistroFormatter.success({
          bistroMode: finalBistroMode,
          message: 'Baseline directory is not tracked by git (recommended) ✓',
        }),
      );
    }

    // Validate baseline source configuration
    console.log(
      bistroFormatter.middle({
        bistroMode: finalBistroMode,
        emoji: '📋',
        message: 'Validating baseline source configuration...',
      }),
    );

    if (inCI && config.baselineSource.type === 'local') {
      const warningMessage =
        '⚠️  WARNING: Using local baselines in CI environment.\n\n' +
        'CI baselines (GitHub artifacts, S3, or Vizstro Cloud) are the recommended source of truth.\n' +
        'Local baselines may not be aligned with the CI baseline source.\n\n' +
        'To use CI baselines, configure in vizstro.config.json:\n' +
        '  "baselineSource": {\n' +
        '    "type": "github-artifacts",\n' +
        '    "artifactName": "vizstro-baselines"\n' +
        '  }\n\n' +
        'Continuing with local baselines...';

      console.warn(
        bistroFormatter.info({
          bistroMode: finalBistroMode,
          message: warningMessage,
        }),
      );
      // Allow continuation - defensive validation, not restrictive
    }

    if (!inCI && config.baselineSource.type !== 'local') {
      console.warn(
        bistroFormatter.info({
          bistroMode: finalBistroMode,
          message: `⚠️  Local environment is configured with CI baseline source (${config.baselineSource.type}). This is unusual but allowed.`,
        }),
      );
    } else {
      console.log(
        bistroFormatter.success({
          bistroMode: finalBistroMode,
          message: `Baseline source configuration is valid (${config.baselineSource.type}) ✓`,
        }),
      );
    }

    // Validate .gitignore entry
    console.log(
      bistroFormatter.middle({
        bistroMode: finalBistroMode,
        emoji: '📝',
        message: 'Checking .gitignore configuration...',
      }),
    );

    const gitignorePath = '.gitignore';
    const fs = await import('fs');
    const hasGitignore = fs.existsSync(gitignorePath);

    if (hasGitignore) {
      const gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
      const hasBaselineEntry = gitignoreContent.includes(config.baselineDir);

      if (hasBaselineEntry) {
        console.log(
          bistroFormatter.success({
            bistroMode: finalBistroMode,
            message: '.gitignore contains baseline directory entry ✓',
          }),
        );
      } else {
        const warningMessage =
          `⚠️  .gitignore does not contain baseline directory entry.\n\n` +
          `Add this line to .gitignore:\n` +
          `  ${config.baselineDir}/`;

        console.warn(
          bistroFormatter.info({
            bistroMode: finalBistroMode,
            message: warningMessage,
          }),
        );
      }
    } else {
      console.warn(
        bistroFormatter.info({
          bistroMode: finalBistroMode,
          message: '⚠️  .gitignore file not found. Create one and add baseline directory entry.',
        }),
      );
    }

    console.log(
      bistroFormatter.end({
        bistroMode: finalBistroMode,
        character: 'tess',
        message: 'Configuration validation complete!',
      }),
    );
  } catch (error) {
    console.error(
      bistroFormatter.error({
        bistroMode: finalBistroMode,
        character: 'tess',
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    process.exit(1);
  }
}

export default check;
