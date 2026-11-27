import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAlgorithm, normalizeNotation, T_DEFINITION, T_PERM } from '../index.js';

test('known T permutation solves the independently stored setup', async () => {
  assert.equal((await validateAlgorithm({ notation: T_PERM }, T_DEFINITION)).status, 'passed');
});
test('wrong sequence fails semantic validation', async () => {
  assert.equal((await validateAlgorithm({ notation: "R U R' U'" }, T_DEFINITION)).status, 'failed');
});
test('recorded AUFs participate in validation', async () => {
  assert.equal((await validateAlgorithm({ notation: `U' ${T_PERM} U`, pre_auf: 'U', post_auf: "U'" }, T_DEFINITION)).status, 'passed');
  assert.equal((await validateAlgorithm({ notation: T_PERM, post_auf: 'U' }, T_DEFINITION)).status, 'failed');
});
test('rejects expansion, rotations, invalid moves and excessive inputs', () => {
  for (const value of ['', '(R U)999999', 'x R', 'Rw', 'R3', 'R '.repeat(201)]) {
    assert.throws(() => normalizeNotation(value));
  }
});
test('normalizes whitespace without changing moves', () => {
  assert.equal(normalizeNotation("  R   U2\nF' "), "R U2 F'");
});
test('unsupported policies are errors, not incorrect algorithms', async () => {
  assert.equal((await validateAlgorithm({ notation: T_PERM }, { ...T_DEFINITION, orientation: 'DF' })).status, 'error');
});
