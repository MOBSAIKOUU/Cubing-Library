import { useEffect, useState } from "react";
import { Link } from "react-router";
import { call } from "../../lib/firebase.js";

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
      const { rows, runs, sources } = await call("loadQueue");
      setRows(rows); setRuns(runs); setSources(sources);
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
      <section className="stack">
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
          <h1>{reviewer ? "Review queue" : "My submissions"}</h1>
        </div>
        <button onClick={refresh} disabled={busy}>
          Refresh
        </button>
      </div>
      <p role="status">{message}</p>
      {!rows.length && <p className="empty">No submissions.</p>}
      {rows.map((s) => {
        const run = runs.find((r) => r.submission_id === s.id);
        const own = s.submitter_id === profileId;
        return (
          <article className="entry stack" key={s.id}>
            <div className="section-top">
              <h2>
                {library.cases.find((c) => c.id === s.case_id)?.name || "Case"}
              </h2>
              <span className="muted">{s.status}</span>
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
                  <p>License: {p.sources?.license_identifier}</p>
                  {p.sources?.url && /^https?:\/\//.test(p.sources.url) && (
                    <a href={p.sources.url} target="_blank" rel="noreferrer">
                      View source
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
                      call("validateSubmission", { submission_id: s.id }),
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
                        call("withdrawSubmission", { id: s.id }),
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
                          call("reviewSubmission", { id: s.id, decision, reason: reasons[s.id] }),
                        )
                      }
                    >
                      {decision === "approved"
                        ? "Approve & publish"
                        : "Reject"}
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
