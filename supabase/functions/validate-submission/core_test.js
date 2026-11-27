import { validateAlgorithm, T_DEFINITION, T_PERM } from '../../../packages/algorithm-core/index.js';

Deno.test('shared cubing validator works in Deno without browser APIs', async () => {
  const passed = await validateAlgorithm({ notation: T_PERM }, T_DEFINITION);
  if (passed.status !== 'passed') throw new Error(JSON.stringify(passed));
  const failed = await validateAlgorithm({ notation: "R U R' U'" }, T_DEFINITION);
  if (failed.status !== 'failed') throw new Error(JSON.stringify(failed));
});
