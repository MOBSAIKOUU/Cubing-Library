import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { PLL_NAMES, T_DEFINITION } from "./algorithm-core.js";
initializeApp();
const db = getFirestore();
// Create only missing catalog documents; never overwrite curated definitions.
for (const [index,name] of PLL_NAMES.entries()) {
  const doc = db.collection("cases").doc(name);
  await db.runTransaction(async tx => { if (!(await tx.get(doc)).exists) tx.create(doc,{name: name+"-perm", slug:name.toLowerCase(), sort_order:index, case_set_id:"3x3x3-cfop-pll"}); });
}
const doc = db.collection("case_definitions").doc("t-v1");
await db.runTransaction(async tx => { if (!(await tx.get(doc)).exists) tx.create(doc,{...T_DEFINITION,case_id:"T",version:1}); });
console.log("Catalog seeded. No published algorithms or reviewer roles were created.");
