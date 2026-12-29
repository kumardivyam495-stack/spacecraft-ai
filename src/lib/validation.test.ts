import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeImageSrc,
  validateBudgetAmount,
  validateDimension,
  validateImageFile,
  validateProjectName,
} from './validation';

test('validateImageFile accepts jpg/png/webp up to 20MB and rejects invalid types or oversize', () => {
  assert.equal(validateImageFile({ type: 'image/jpeg', size: 1024 * 1024 }).valid, true);
  assert.equal(validateImageFile({ type: 'image/webp', size: 20 * 1024 * 1024 }).valid, true);
  assert.equal(validateImageFile({ type: 'application/pdf', size: 5000 }).valid, false);
  assert.equal(validateImageFile({ type: 'image/png', size: 21 * 1024 * 1024 }).valid, false);
  assert.equal(validateImageFile({ type: 'image/png', size: 0 }).valid, false);
});

test('validateBudgetAmount checks bounds', () => {
  assert.equal(validateBudgetAmount(250000).valid, true);
  assert.equal(validateBudgetAmount(5000).valid, false);
  assert.equal(validateBudgetAmount(NaN).valid, false);
});

test('validateDimension permits empty optional input and rejects negative values', () => {
  assert.equal(validateDimension(''), true);
  assert.equal(validateDimension('14.5'), true);
  assert.equal(validateDimension('-3'), false);
  assert.equal(validateDimension('abc'), false);
});

test('validateProjectName enforces non-empty and length cap', () => {
  assert.equal(validateProjectName('Courtyard Living Room').valid, true);
  assert.equal(validateProjectName('   ').valid, false);
});

test('isSafeImageSrc blocks javascript URIs and permits generated assets', () => {
  assert.equal(isSafeImageSrc('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafeImageSrc('javascript:alert(1)'), false);
  assert.equal(isSafeImageSrc(''), false);
});
