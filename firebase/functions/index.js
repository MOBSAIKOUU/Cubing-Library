import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { createHash } from "node:crypto";
import { validateAlgorithm, normalizeNotation, VALIDATOR_VERSION, CUBING_VERSION } from "./algorithm-core.js";
initializeApp();
const db = getFirestore();
const now = () => new Date().toISOString();
const ref = (name, id) => db.collection(name).doc(id);
const fail = (message, code = "failed-precondition") => { throw new HttpsError(code, message); };
const callable = fn => onCall({ region: "us-central1", maxInstances: 10 }, async request => {
  if (!request.auth) fail("Sign in first.", "unauthenticated");
  return fn(request.auth.uid, request.data || {});
});
const rows = snap => snap.docs.map(d => ({ ...d.data(), id: d.id }));
const reviewer = async uid => { const r = (await ref("roles", uid).get()).data(); return ["reviewer", "admin"].includes(r?.role); };
function text(value, max, required = false) {
  if (typeof value !== "string" || value.length > max || (required && !value.trim())) fail("Invalid or missing text.", "invalid-argument");
  return value;
}
function id(value) { if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(value)) fail("Invalid ID.", "invalid-argument"); return value; }
async function getSubmission(uid, value) {
  const doc = await ref("submissions", id(value)).get();
  if (!doc.exists) fail("Submission not found.", "not-found");
  const s = { ...doc.data(), id: doc.id };
  if (s.submitter_id !== uid && !await reviewer(uid)) fail("Access denied.", "permission-denied");
  return s;
}
export const registerProfile = callable(async (uid, data) => {
  // Profile IDs are Firebase Auth UIDs. Username uniqueness is transactional.
  const fallback = "cuber_" + createHash("sha256").update(uid).digest("hex").slice(0,24);
  const suggested = /^[a-z0-9_]{3,30}$/.test(data.username || "") ? data.username : fallback;
  await db.runTransaction(async tx => {
    const profile = ref("profiles", uid);
    if ((await tx.get(profile)).exists) return;
    let username = suggested;
    if ((await tx.get(ref("usernames", username))).exists) username = fallback;
    const reservation = ref("usernames", username);
    const existing = await tx.get(reservation);
    if (existing.exists && existing.data().uid !== uid) fail("Username unavailable.");
    tx.create(profile, { username, display_name: suggested });
    tx.set(reservation, { uid });
  });
  return { id: uid, reviewer: await reviewer(uid) };
});
export const createSubmission = callable(async (uid, p) => {
  const definitionId = id(p.definition_id);
  const notation = text(p.notation,1500,true);
  let normalized;
  try { normalized = normalizeNotation(notation); } catch (e) { fail(e.message, "invalid-argument"); }
  const pre_auf = p.pre_auf ?? "", post_auf = p.post_auf ?? "";
  if (![pre_auf,post_auf].every(v => ["", "U", "U'", "U2"].includes(v))) fail("Invalid AUF.");
  const notes = text(p.notes ?? "",4000);
  const source = p.source || {};
  const sources = { title: text(source.title,300,true), url: text(source.url ?? "",2000), license_identifier: text(source.license,200,true) };
  if (sources.url && !/^https?:\/\//.test(sources.url)) fail("Source URL must use HTTP or HTTPS.");
  const attribution_text = text(source.attribution,2000,true);
  const targetId = p.target_algorithm_id ? id(p.target_algorithm_id) : null;
  const baseId = p.base_revision_id ? id(p.base_revision_id) : null;
  if (!!targetId !== !!baseId) fail("Revision proposals require a target and base revision.");
  const submissionRef = db.collection("submissions").doc();
  await db.runTransaction(async tx => {
    const profile = await tx.get(ref("profiles",uid));
    const definition = await tx.get(ref("case_definitions",definitionId));
    const rateRef = ref("submission_limits",uid);
    const rate = (await tx.get(rateRef)).data();
    if (!profile.exists || !definition.exists) fail("Profile or case definition missing.");
    const recent = (rate?.times || []).filter(t => t > Date.now()-3600000);
    if (recent.length >= 10) fail("Limit: ten submissions per hour.","resource-exhausted");
    const case_id = definition.data().case_id;
    if (targetId) {
      const target = (await tx.get(ref("algorithms",targetId))).data();
      const base = (await tx.get(ref("algorithm_revisions",baseId))).data();
      if (!target || target.status !== "published" || target.case_id !== case_id || base?.algorithm_id !== targetId || base.revision_number !== target.current_revision_number) fail("Published revision changed; submit a fresh proposal.");
    }
    const input_hash = createHash("sha256").update(JSON.stringify([definitionId,normalized,pre_auf,post_auf])).digest("hex");
    tx.create(submissionRef, { case_id, case_definition_id: definitionId, submitter_id: uid, notation, normalized_notation: normalized, pre_auf, post_auf, notes, target_algorithm_id: targetId, base_revision_id: baseId, input_hash, status: "pending", created_at: now(), validation_count: 0, source: { sources, attribution_text } });
    tx.set(rateRef,{ times: [...recent,Date.now()] });
  });
  return submissionRef.id;
});
export const loadQueue = callable(async uid => {
  const isReviewer = await reviewer(uid);
  const snapshot = await db.collection("submissions").where(isReviewer ? "status" : "submitter_id", "==", isReviewer ? "pending" : uid).limit(100).get();
  const submissions = rows(snapshot).sort((a,b)=>b.created_at.localeCompare(a.created_at));
  return { rows: submissions, runs: submissions.flatMap(s => s.validation_runs || []), sources: submissions.map(s => ({ submission_id: s.id, ...s.source })) };
});
export const validateSubmission = callable(async (uid,p) => {
  const s = await getSubmission(uid,p.submission_id);
  const definition = (await ref("case_definitions",s.case_definition_id).get()).data();
  const result = await validateAlgorithm(s,definition);
  await db.runTransaction(async tx => {
    const submissionRef = ref("submissions",s.id);
    const current = (await tx.get(submissionRef)).data();
    if (current.status !== "pending") fail("Submission is no longer pending.");
    const latest = current.validation_runs?.[0];
    if (latest && latest.status !== "error" && latest.input_hash === current.input_hash && latest.validator_version === VALIDATOR_VERSION && latest.cubing_version === CUBING_VERSION) return;
    if (current.validation_count >= 5) fail("Validation retry limit reached.","resource-exhausted");
    const run = { id: db.collection("validation_runs").doc().id, submission_id: s.id, input_hash: current.input_hash, ...result, result_details: result, created_at: now() };
    tx.update(submissionRef,{ validation_count: current.validation_count+1, validation_runs: [run,...(current.validation_runs || [])] });
  });
  return result;
});
export const withdrawSubmission = callable(async (uid,p) => {
  const submissionRef = ref("submissions",id(p.id));
  await db.runTransaction(async tx => {
    const s = (await tx.get(submissionRef)).data();
    if (!s || s.submitter_id !== uid) fail("Only the owner can withdraw this proposal.","permission-denied");
    if (s.status !== "pending") fail("Submission is no longer pending.");
    tx.update(submissionRef,{status:"withdrawn"});
  });
  return { saved:true };
});
export const reviewSubmission = callable(async (uid,p) => {
  const submissionRef = ref("submissions",id(p.id));
  const reason = text(p.reason,4000,true);
  if (!["approved","rejected"].includes(p.decision)) fail("Invalid decision.");
  await db.runTransaction(async tx => {
    const role = (await tx.get(ref("roles",uid))).data();
    if (!["reviewer","admin"].includes(role?.role)) fail("Reviewer access required.","permission-denied");
    const s = (await tx.get(submissionRef)).data();
    if (!s || s.status !== "pending") fail("Submission is no longer pending.");
    if (s.submitter_id === uid) fail("Contributors cannot review their own work.","permission-denied");
    if (p.decision === "approved") {
      const run = s.validation_runs?.[0];
      if (run?.status !== "passed" || run.input_hash !== s.input_hash || run.validator_version !== VALIDATOR_VERSION || run.cubing_version !== CUBING_VERSION) fail("A current passing server validation is required.");
      const algorithmRef = s.target_algorithm_id ? ref("algorithms",s.target_algorithm_id) : db.collection("algorithms").doc();
      let revision_number = 1;
      if (s.target_algorithm_id) {
        const a = (await tx.get(algorithmRef)).data();
        const base = (await tx.get(ref("algorithm_revisions",s.base_revision_id))).data();
        if (!a || a.status !== "published" || a.case_id !== s.case_id || base?.algorithm_id !== algorithmRef.id || a.current_revision_number !== base.revision_number) fail("Published revision changed; submit a fresh proposal.");
        revision_number = a.current_revision_number+1;
      }
      // Per-case sequence registry makes concurrent duplicate approvals conflict.
      const registryRef = ref("sequence_registry",s.case_id);
      const registry = (await tx.get(registryRef)).data()?.entries || {};
      const key = createHash("sha256").update(JSON.stringify([s.normalized_notation,s.pre_auf,s.post_auf])).digest("hex");
      if (registry[key] && registry[key] !== algorithmRef.id) fail("This sequence and AUFs are already published.");
      for (const [k,v] of Object.entries(registry)) if (v === algorithmRef.id) delete registry[k];
      registry[key] = algorithmRef.id;
      const revisionRef = db.collection("algorithm_revisions").doc();
      tx.create(revisionRef,{ algorithm_id:algorithmRef.id, case_id:s.case_id, revision_number, case_definition_id:s.case_definition_id, notation:s.notation, normalized_notation:s.normalized_notation, pre_auf:s.pre_auf, post_auf:s.post_auf, notes:s.notes, contributor_id:s.submitter_id, origin_submission_id:submissionRef.id, published_at:now() });
      tx.create(ref("revision_sources",revisionRef.id),{ revision_id:revisionRef.id, ...s.source });
      tx.set(algorithmRef,{case_id:s.case_id,status:"published",current_revision_number:revision_number},{merge:true});
      tx.set(registryRef,{entries:registry});
    }
    tx.create(db.collection("reviews").doc(),{ submission_id:submissionRef.id,reviewer_id:uid,decision:p.decision,reason,created_at:now() });
    tx.update(submissionRef,{status:p.decision});
  });
  return { saved:true };
});
