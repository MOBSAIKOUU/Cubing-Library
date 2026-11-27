import { useEffect, useState } from "react";
import { Link } from "react-router";
import { supabase, unwrap } from "../../lib/supabase.js";

export default function Queue({ profileId, reviewer, library, onPublished }) {
  const [rows, setRows] = useState([]);
  const [runs, setRuns] = useState([]);
  const [sources, setSources] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [reasons, setReasons] = useState({});
  async function refresh() {
    if (!profileId) return;
    try {
      let query = supabase
        .from("submissions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      query = reviewer
        ? query.eq("status", "pending")
        : query.eq("submitter_id", profileId);
      const data = unwrap(await query);
      setRows(data);
      if (data.length) {
        const ids = data.map((r) => r.id);
        const [validations, provenance] = await Promise.all([
          supabase
            .from("validation_runs")
            .select("*")
            .in("submission_id", ids)
            .order("created_at", { ascending: false }),
          supabase
            .from("submission_sources")
            .select(
              "submission_id,attribution_text,sources(title,url,license_identifier)",
            )
            .in("submission_id", ids),
        ]);
        setRuns(unwrap(validations));
        setSources(unwrap(provenance));
      }
    } catch (e) {
      setMessage(e.message);
    }
  }
  useEffect(() => {
    refresh();
  }, [profileId, reviewer]);
  async function act(callback) {
    setBusy(true);
    setMessage("");
    try {
      await callback();
      await refresh();
      await onPublished();
      setMessage("Saved.");
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!profileId)
    return (
      <section className="panel">
        <h1>Contributions</h1>
        <p>
          <Link to="/auth">Sign in</Link> to see your submissions.
        </p>
      </section>
    );
  return (
    <section className="stack">
      <div className="section-top">
        <div>
          <span className="eyebrow">COMMUNITY WORKSPACE</span>
          <h1>{reviewer ? "Review queue" : "My submissions"}</h1>
        </div>
        <button onClick={refresh} disabled={busy}>
          Refresh
        </button>
      </div>
      <p>
        Proposals are immutable after submission. A reviewer cannot approve or
        reject their own contribution.
      </p>
      <p role="status">{message}</p>
      {!rows.length && <p className="panel empty">No submissions to show.</p>}
      {rows.map((s) => {
        const run = runs.find((r) => r.submission_id === s.id);
        const own = s.submitter_id === profileId;
        return (
          <article className="panel stack" key={s.id}>
            <div className="section-top">
              <h2>
                {library.cases.find((c) => c.id === s.case_id)?.name || "Case"}
              </h2>
              <span className="badge">{s.status}</span>
            </div>
            <p className="notation sequence">
              {s.pre_auf && `Pre: ${s.pre_auf} · `}
              {s.notation}
              {s.post_auf && ` · Post: ${s.post_auf}`}
            </p>
            <p>{s.notes}</p>
            <p>
              Server validation: <strong>{run?.status || "not run"}</strong>
              {run && ` — ${run.result_details.message}`}
            </p>
            <small>
              {s.target_algorithm_id ? "Revision proposal" : "New algorithm"} ·{" "}
              {new Date(s.created_at).toLocaleString()}
            </small>
            {sources
              .filter((p) => p.submission_id === s.id)
              .map((p, i) => (
                <div key={i}>
                  <strong>{p.sources?.title}</strong>
                  <p>{p.attribution_text}</p>
                  <p>License / permission: {p.sources?.license_identifier}</p>
                  {p.sources?.url && /^https?:\/\//.test(p.sources.url) && (
                    <a href={p.sources.url} target="_blank" rel="noreferrer">
                      Inspect source
                    </a>
                  )}
                </div>
              ))}
            {s.status === "pending" && (
              <div className="actions">
                <button
                  disabled={
                    busy ||
                    runs.filter((r) => r.submission_id === s.id).length >= 5
                  }
                  onClick={() =>
                    act(async () =>
                      unwrap(
                        await supabase.functions.invoke("validate-submission", {
                          body: { submission_id: s.id },
                        }),
                      ),
                    )
                  }
                >
                  Run server validation
                </button>
                {own && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      act(async () =>
                        unwrap(
                          await supabase.rpc("withdraw_submission", {
                            p_id: s.id,
                          }),
                        ),
                      )
                    }
                  >
                    Withdraw submission
                  </button>
                )}
              </div>
            )}
            {reviewer && !own && s.status === "pending" && (
              <>
                <label>
                  Review reason
                  <textarea
                    aria-label="Review reason"
                    required
                    maxLength={4000}
                    value={reasons[s.id] || ""}
                    onChange={(e) =>
                      setReasons({ ...reasons, [s.id]: e.target.value })
                    }
                    placeholder="Confirm correctness, usefulness, attribution and permission to reuse."
                  />
                </label>
                <div className="actions">
                  {["approved", "rejected"].map((decision) => (
                    <button
                      key={decision}
                      className={decision === "approved" ? "primary" : ""}
                      disabled={
                        busy ||
                        !reasons[s.id]?.trim() ||
                        (decision === "approved" && run?.status !== "passed")
                      }
                      onClick={() =>
                        act(async () =>
                          unwrap(
                            await supabase.rpc("review_submission", {
                              p_id: s.id,
                              p_decision: decision,
                              p_reason: reasons[s.id],
                            }),
                          ),
                        )
                      }
                    >
                      {decision === "approved"
                        ? "Approve & publish"
                        : "Reject proposal"}
                    </button>
                  ))}
                </div>
              </>
            )}
            {reviewer && own && (
              <p className="notice">
                Your contribution requires another reviewer.
              </p>
            )}
          </article>
        );
      })}
    </section>
  );
}
