#!/usr/bin/env node

import { Command } from 'commander';
import check from './scripts/check/check';
import config from './scripts/config/config';
import diff from './scripts/diff/diff';
import doctor from './scripts/doctor/doctor';
import init from './scripts/init/init';
import report from './scripts/report/report';
import sync from './scripts/sync/sync';

const program = new Command();

program.name('vizstro').description('The visual testing bistro 👨‍🍳').version('0.1.0');

program.command('init').description('Initialize Vizstro in the project').action(init);

program
  .command('config')
  .description('Manage Vizstro configuration')
  .option('--workers <number>', 'Set number of parallel workers')
  .option('--bistro-mode <boolean>', 'Enable/disable bistro mode')
  .option('--git-ref <string>', 'Set git reference for baseline sync')
  .action(config);

program.command('sync').description('Sync baselines from main branch').action(sync);

program
  .command('diff')
  .description('Run visual regression diff')
  .option('--bistro-mode', 'Enable bistro mode output')
  .action(diff);

program.command('report').description('Open the generated interactive diff report').action(report);

program.command('check').description('Validate project configuration').action(check);

program
  .command('doctor')
  .description('Health check and repair configuration issues')
  .action(doctor);

program.parse();
