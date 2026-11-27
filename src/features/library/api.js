import { app, readRows } from "../../lib/firebase.js";
export async function loadLibrary() {
  if (!app) return { cases: [], definitions: [], algorithms: [], revisions: [], profiles: [] };
  const cases = (await readRows("cases", [["case_set_id", "==", "3x3x3-cfop-pll"]])).sort((a,b) => a.sort_order-b.sort_order);
  const [definitions, algorithms, revisions, profiles] = await Promise.all([readRows("case_definitions"), readRows("algorithms"), readRows("algorithm_revisions"), readRows("profiles")]);
  const ids = new Set(cases.map(c => c.id));
  return { cases, definitions: definitions.filter(d => ids.has(d.case_id)).sort((a,b)=>b.version-a.version), algorithms: algorithms.filter(a=>ids.has(a.case_id)), revisions: revisions.filter(r=>ids.has(r.case_id)).sort((a,b)=>b.revision_number-a.revision_number), profiles };
}
