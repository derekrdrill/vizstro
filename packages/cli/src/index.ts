#!/usr/bin/env node

import { Command } from 'commander';
import diff from './scripts/diff/diff.js';
import init from './scripts/init/init.js';
import report from './scripts/report/report.js';
import sync from './scripts/sync/sync.js';

const program = new Command();

program
  .name('viz')
  .description('Vizstro 🍽️ — Local-first visual testing. Own your kitchen, control your results.')
  .version('0.1.0');

program.command('init').description('Initialize Vizstro in the project').action(init);

program
  .command('sync')
  .description('Sync baselines from the configured baseline branch')
  .option(
    '--branch <ref>',
    'Git branch/ref to sync from (overrides vizstro.config.json baselineRef)',
  )
  .action(sync);

program
  .command('diff')
  .description('Run visual regression diff')
  .option('--update', 'Update snapshots instead of comparing')
  .action(diff);

program.command('report').description('Open the Diffany visual report').action(report);

program.parse();
