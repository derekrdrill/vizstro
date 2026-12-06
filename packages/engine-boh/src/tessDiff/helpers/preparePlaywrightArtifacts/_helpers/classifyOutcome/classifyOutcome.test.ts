import { describe, expect, it } from 'vitest';
import classifyOutcome from './classifyOutcome.js';
import type { ReporterTestResult } from './classifyOutcome.js';

const passed: ReporterTestResult = { status: 'passed' };
const added: ReporterTestResult = {
  errors: [{ message: 'VIZSTRO_NEW_STORY: button--primary' }],
  status: 'failed',
};
const changedByAttachment: ReporterTestResult = {
  attachments: [{ name: 'button--primary-diff', path: '/tmp/button--primary-diff.png' }],
  errors: [{ message: 'expect failed' }],
  status: 'failed',
};
const changedByMessage: ReporterTestResult = {
  errors: [{ message: '120 pixels (ratio 0.01 of all image pixels) are different.' }],
  status: 'failed',
};
const errored: ReporterTestResult = {
  errors: [{ message: 'Timeout 10000ms exceeded while waiting for #root' }],
  status: 'timedOut',
};

describe('classifyOutcome', () => {
  it.each([
    { expected: 'passed', name: 'passed', result: passed },
    { expected: 'added', name: 'new story', result: added },
    {
      expected: 'added',
      name: 'missing snapshot',
      result: { errors: [{ value: "snapshot doesn't exist" }] },
    },
    { expected: 'changed', name: 'comparison attachment', result: changedByAttachment },
    { expected: 'changed', name: 'mismatch wording', result: changedByMessage },
    { expected: 'errored', name: 'infra failure', result: errored },
    { expected: 'errored', name: 'no detail at all', result: { status: 'failed' } },
  ])('classifies $name as $expected', ({ expected, result }) => {
    expect(classifyOutcome({ isUpdate: false, result })).toBe(expected);
  });

  it.each([
    { name: 'added', result: added },
    { name: 'changed', result: changedByAttachment },
    { name: 'errored', result: errored },
  ])('returns errored for a would-be $name result in update mode', ({ result }) => {
    expect(classifyOutcome({ isUpdate: true, result })).toBe('errored');
  });

  it('still reports passed in update mode', () => {
    expect(classifyOutcome({ isUpdate: true, result: passed })).toBe('passed');
  });

  it('serializes to a standalone function', () => {
    const revived = new Function(`${classifyOutcome.toString()}; return classifyOutcome;`)();

    expect(revived({ isUpdate: false, result: changedByAttachment })).toBe('changed');
  });
});
