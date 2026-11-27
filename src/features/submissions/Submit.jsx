import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { validateAlgorithm } from "@cubing-library/algorithm-core";
import { supabase, unwrap } from "../../lib/supabase.js";

const empty = {
  notation: "",
  pre_auf: "",
  post_auf: "",
  notes: "",
  title: "",
  url: "",
  license: "",
  attribution: "",
};

export default function Submit({ library, user, profileId }) {
  const [search] = useSearchParams();
  const editId = search.get("edit");
  const target = library.algorithms.find(
    (a) => a.id === editId && a.status === "published",
  );
  const base =
    target &&
    library.revisions.find(
      (r) =>
        r.algorithm_id === target.id &&
        r.revision_number === target.current_revision_number,
    );

  const storageKey = `cubing-library:draft:${user?.id || "local"}:${editId || "new"}`;
  const [form, setForm] = useState(() => {
    try {
      return {
        ...empty,
        ...(base
          ? {
              notation: base.notation,
              pre_auf: base.pre_auf,
              post_auf: base.post_auf,
              notes: base.notes,
              definition: base.case_definition_id,
            }
          : {}),
        ...JSON.parse(localStorage.getItem(storageKey) || "{}"),
      };
    } catch {
      return { ...empty };
    }
  });
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const options = library.definitions.filter(
    (d, i, all) =>
      (!target || d.case_id === target.case_id) &&
      all.findIndex((item) => item.case_id === d.case_id) === i,
  );
  const definition =
    options.find((d) => d.id === form.definition) || options[0];
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(form));
    } catch {
      /* storage can be unavailable */
    }
  }, [form, storageKey]);
  async function validate() {
    setBusy(true);
    try {
      setResult(await validateAlgorithm(form, definition));
    } finally {
      setBusy(false);
    }
  }
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const local = await validateAlgorithm(form, definition);
      setResult(local);
      if (local.status !== "passed")
        throw new Error("Resolve the validation result before submitting.");
      const id = unwrap(
        await supabase.rpc("create_submission", {
          p_definition_id: definition.id,
          p_notation: form.notation,
          p_pre_auf: form.pre_auf,
          p_post_auf: form.post_auf,
          p_notes: form.notes,
          p_source: {
            title: form.title,
            url: form.url,
            license: form.license,
            attribution: form.attribution,
          },
          p_target_algorithm_id: target?.id || null,
          p_base_revision_id: base?.id || null,
        }),
      );
      // The frozen proposal exists even if the validation service is unavailable.
      try {
        unwrap(
          await supabase.functions.invoke("validate-submission", {
            body: { submission_id: id },
          }),
        );
        setMessage(
          "Submitted and server-validated. An independent reviewer can now review it.",
        );
      } catch (error) {
        setMessage(
          `Submission saved. Server validation needs a retry from My submissions: ${error.message}`,
        );
      }
      setForm({ ...empty });
      setResult(null);
      try {
        localStorage.removeItem(storageKey);
      } catch {
        /* optional */
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }
  const change = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
    setResult(null);
  };
  return (
    <section className="panel form-panel">
      <span className="eyebrow">
        A BETTER LIBRARY, ONE CONTRIBUTION AT A TIME
      </span>
      <h1>{target ? "Propose a revision" : "Submit an algorithm"}</h1>
      <p>
        Drafts save in this browser. Submissions are frozen and require server
        validation and independent review.
      </p>
      {editId && !base ? (
        <p role="alert">This published algorithm could not be found.</p>
      ) : (
        <form onSubmit={submit} className="stack">
          <label>
            Case
            <select
              name="definition"
              value={definition?.id || ""}
              onChange={change}
              disabled={!options.length}
            >
              {options.map((d) => (
                <option key={d.id} value={d.id}>
                  {library.cases.find((c) => c.id === d.case_id)?.name} ·
                  definition v{d.version}
                </option>
              ))}
            </select>
          </label>
          {!options.length && <p>No curated definitions are available yet.</p>}
          <label>
            Algorithm
            <textarea
              aria-label="Algorithm"
              name="notation"
              value={form.notation}
              onChange={change}
              required
              maxLength={1500}
              placeholder="R U R' U' …"
              className="notation"
            />
          </label>
          <p className="muted">
            Version 1 supports explicit U, R, F, D, L, B moves with prime or 2
            suffixes. U is up; F faces you.
          </p>
          <div className="two-columns">
            {["pre_auf", "post_auf"].map((name) => (
              <label key={name}>
                {name === "pre_auf" ? "Before algorithm" : "After algorithm"}
                <select name={name} value={form[name]} onChange={change}>
                  {["", "U", "U'", "U2"].map((v) => (
                    <option key={v} value={v}>
                      {v || "No AUF"}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={validate}
            disabled={busy || !definition}
          >
            Check algorithm
          </button>
          {result && (
            <p
              role="status"
              className={
                result.status === "passed" ? "success notice" : "notice"
              }
            >
              {result.message} <small>Browser check only.</small>
            </p>
          )}
          <label>
            Notes
            <textarea
              aria-label="Notes"
              name="notes"
              maxLength={4000}
              value={form.notes}
              onChange={change}
              placeholder="Execution tips or why this revision helps"
            />
          </label>
          <h2>Source & attribution</h2>
          <p>
            Describe where the sequence came from and the basis for reusing the
            source material. Unknown licensing requires review.
          </p>
          <label>
            Source title
            <input
              name="title"
              value={form.title}
              onChange={change}
              maxLength={300}
              required
            />
          </label>
          <label>
            Source URL (optional)
            <input
              name="url"
              type="url"
              pattern="https?://.*"
              value={form.url}
              onChange={change}
              maxLength={2000}
            />
          </label>
          <label>
            License or permission information
            <input
              name="license"
              value={form.license}
              onChange={change}
              maxLength={300}
              required
              placeholder="License identifier, permission, or unknown"
            />
          </label>
          <label>
            Attribution
            <textarea
              aria-label="Attribution"
              name="attribution"
              value={form.attribution}
              onChange={change}
              maxLength={2000}
              required
            />
          </label>
          {(!user || !profileId) && (
            <p>
              <Link to="/auth">Sign in</Link> and create a profile to submit.
              You can test notation here without an account.
            </p>
          )}
          <button
            className="primary"
            disabled={busy || !supabase || !profileId || !definition}
          >
            {busy ? "Working…" : "Submit for independent review"}
          </button>
        </form>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
