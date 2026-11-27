import { createClient } from "@supabase/supabase-js";
import {
  validateAlgorithm,
  VALIDATOR_VERSION,
  CUBING_VERSION,
} from "../../../packages/algorithm-core/index.js";

// verify_jwt is disabled at the gateway for publishable-key compatibility.
// Every non-OPTIONS request is verified against Supabase Auth below.
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const respond = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

Deno.serve(async (request) => {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  if (request.method !== "POST")
    return respond({ error: "Method not allowed" }, 405);
  try {
    const token = request.headers
      .get("Authorization")
      ?.replace(/^Bearer\s+/i, "");
    if (!token) return respond({ error: "Sign in first" }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY"), {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false },
    });
    const { data: auth, error: authError } = await caller.auth.getUser(token);
    if (authError || !auth.user)
      return respond({ error: "Invalid session" }, 401);
    // Bound body reading before parsing, even when Content-Length is absent.
    const reader = request.body?.getReader();
    if (!reader) return respond({ error: "Missing request body" }, 400);
    let size = 0;
    const chunks = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 1024) {
        await reader.cancel();
        return respond({ error: "Request too large" }, 413);
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    let payload;
    try {
      payload = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      return respond({ error: "Invalid JSON" }, 400);
    }
    const id = payload?.submission_id;
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id))
      return respond({ error: "Invalid submission ID" }, 400);
    // Caller-scoped RLS permits only owner or reviewer access.
    const { data: submission, error } = await caller
      .from("submissions")
      .select("*")
      .eq("id", id)
      .single();
    if (error || !submission)
      return respond({ error: "Submission not found or not accessible" }, 404);
    if (submission.status !== "pending")
      return respond({ error: "Submission is no longer pending" }, 409);
    const { data: previous, error: previousError } = await caller
      .from("validation_runs")
      .select("*")
      .eq("submission_id", id)
      .order("created_at", { ascending: false })
      .limit(1);
    if (previousError) throw previousError;
    const last = previous?.[0];
    if (
      last &&
      last.status !== "error" &&
      last.input_hash === submission.input_hash &&
      last.validator_version === VALIDATOR_VERSION &&
      last.cubing_version === CUBING_VERSION
    ) {
      return respond(last.result_details);
    }
    const { data: definition, error: definitionError } = await caller
      .from("case_definitions")
      .select("*")
      .eq("id", submission.case_definition_id)
      .single();
    if (definitionError) throw definitionError;
    const result = await validateAlgorithm(submission, definition);
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), {
      auth: { persistSession: false },
    });
    const { error: saveError } = await admin.rpc("record_validation", {
      p_id: id,
      p_hash: submission.input_hash,
      p_result: result,
    });
    if (saveError) throw saveError;
    return respond(result);
  } catch (error) {
    console.error("Validation request failed:", error.message);
    return respond(
      {
        error:
          "Validation service could not complete the request. Retry later.",
      },
      500,
    );
  }
});
