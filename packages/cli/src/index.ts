#!/usr/bin/env node

import { Command } from 'commander';
import { readConfig, updateConfig } from '@vizstro/core/src/chefVizConfig';
import chefVizInit from '@vizstro/core/src/chefVizInit';
import type { VizstroConfig } from '@vizstro/shared/src/types';

const program = new Command();

program.name('vizstro').description('The visual testing bistro 👨‍🍳').version('0.1.0');

program
  .command('init')
  .description('Initialize Vizstro in the project')
  .action(async () => {
    try {
      await chefVizInit({});
      console.log('✔ Vizstro initialized successfully');
      console.log('Config file created at vizstro.config.json');
      console.log('Default baselines folder created.');
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('config')
  .description('Manage Vizstro configuration')
  .option('--workers <number>', 'Set number of parallel workers')
  .option('--bistro-mode <boolean>', 'Enable/disable bistro mode')
  .option('--git-ref <string>', 'Set git reference for baseline sync')
  .action(async options => {
    try {
      const config = readConfig({});
      const updates: Partial<VizstroConfig> = {};

      if (options.workers) {
        updates.parallelization = { workers: Number(options.workers) };
      }
      if (options.bistroMode !== undefined) {
        updates.bistroMode = options.bistroMode === 'true';
      }
      if (options.gitRef) {
        updates.dependencyGraph = { ...config.dependencyGraph, gitRef: options.gitRef };
      }

      if (Object.keys(updates).length === 0) {
        console.log(JSON.stringify(config, null, 2));
      } else {
        updateConfig({ updates });
        console.log('✔ Configuration updated');
      }
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

// Placeholder commands - will be implemented in engine packages
program
  .command('sync')
  .description('Sync baselines from main branch')
  .action(async () => {
    console.log("viz_sync - Coming soon (Sous Tess's domain)");
  });

program
  .command('diff')
  .description('Run visual regression diff')
  .option('--bistro-mode', 'Enable bistro mode output')
  .action(async () => {
    console.log("viz_diff - Coming soon (Sous Tess & Diffany's domain)");
  });

program
  .command('report')
  .description('Open the generated interactive diff report')
  .action(async () => {
    console.log("viz_report - Coming soon (Diffany's domain)");
  });

program
  .command('check')
  .description('Validate project configuration')
  .action(async () => {
    console.log("viz_check - Coming soon (Sous Tess's domain)");
  });

program
  .command('doctor')
  .description('Health check and repair configuration issues')
  .action(async () => {
    console.log("viz_doctor - Coming soon (Sous Tess's domain)");
  });

program.parse();
