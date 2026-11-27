import { Alg } from 'cubing/alg';
import { puzzles } from 'cubing/puzzles';

export const VALIDATOR_VERSION = 'pll-strict-v1';
export const CUBING_VERSION = '0.63.3';
export const T_PERM = "R U R' U' R' F R2 U' R' U' R U R' F'";
// Stored independently from the candidate. Do not derive this from user input.
export const T_DEFINITION = Object.freeze({
  setup_alg: "F R U' R' U R U R2 F' R U R U' R'",
  orientation: 'UF',
  validation_spec: { policy: VALIDATOR_VERSION, puzzle: '3x3x3' },
});
export const PLL_NAMES = ['Aa', 'Ab', 'E', 'F', 'Ga', 'Gb', 'Gc', 'Gd', 'H', 'Ja', 'Jb', 'Na', 'Nb', 'Ra', 'Rb', 'T', 'Ua', 'Ub', 'V', 'Y', 'Z'];

export function normalizeNotation(input) {
  if (typeof input !== 'string' || !input.trim() || input.length > 1500) {
    throw new Error('Enter between 1 and 1,500 characters.');
  }
  // First release deliberately accepts only explicit outer-face moves. No
  // grouping or repetition can expand into an unbounded workload.
  const tokens = input.trim().split(/\s+/);
  if (tokens.length > 200 || tokens.some((token) => !/^[URFDLB](?:2|')?$/.test(token))) {
    throw new Error("Use at most 200 outer-face moves, separated by spaces (for example R U R' U2).");
  }
  return new Alg(tokens.join(' ')).toString();
}

export async function validateAlgorithm({ notation, pre_auf = '', post_auf = '' }, definition) {
  const metadata = { validator_version: VALIDATOR_VERSION, cubing_version: CUBING_VERSION };
  let normalized_notation;
  try {
    normalized_notation = normalizeNotation(notation);
    if (![pre_auf, post_auf].every((value) => ['', 'U', "U'", 'U2'].includes(value))) {
      throw new Error('AUF must be empty, U, U\', or U2.');
    }
  } catch (error) {
    return { ...metadata, status: 'failed', message: error.message };
  }
  if (definition?.validation_spec?.policy !== VALIDATOR_VERSION ||
      definition.validation_spec.puzzle !== '3x3x3' || definition.orientation !== 'UF') {
    return { ...metadata, status: 'error', message: 'This case definition is not supported by this validator.' };
  }
  try {
    // Catalog setups use the same bounded notation subset.
    const setup = normalizeNotation(definition.setup_alg);
    const kpuzzle = await puzzles['3x3x3'].kpuzzle();
    const result = kpuzzle.algToTransformation([setup, pre_auf, normalized_notation, post_auf].filter(Boolean).join(' '));
    const passed = result.isIdentityTransformation();
    return { ...metadata, normalized_notation, status: passed ? 'passed' : 'failed',
      message: passed ? 'Solves the canonical case in the recorded orientation.' : 'Does not solve the canonical case with these AUFs.' };
  } catch (error) {
    return { ...metadata, status: 'error', message: 'The validator could not evaluate this case definition.' };
  }
}
