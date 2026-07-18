import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isCorrection, firstLine } from '../../src/core/capture.js';
import { DEFAULT_PATTERNS } from '../../src/core/config.js';

test('isCorrection matches correction phrasing', () => {
  assert.equal(isCorrection('always use pnpm not npm', DEFAULT_PATTERNS), true);
  assert.equal(isCorrection('STOP DOING force pushes', DEFAULT_PATTERNS), true);
  assert.equal(isCorrection('use pnpm not npm here', DEFAULT_PATTERNS), true);
});

test('isCorrection ignores ordinary questions', () => {
  assert.equal(isCorrection('what does this function do?', DEFAULT_PATTERNS), false);
  assert.equal(isCorrection('add a test for the parser', DEFAULT_PATTERNS), false);
});

test('firstLine trims and caps', () => {
  assert.equal(firstLine('  hello \nworld'), 'hello');
  assert.equal(firstLine('x'.repeat(400)).length, 300);
});
