import { useState } from "react";
import { Link, useParams } from "react-router";
import PuzzlePlayer from "../../components/PuzzlePlayer.jsx";
import { revisionSources } from "../../lib/firebase.js";

export function Library({ library, caseBasePath = "/cases" }) {
  const [query, setQuery] = useState("");
  const [onlyPublished, setOnlyPublished] = useState(false);
  const published = library.algorithms.filter((a) => a.status === "published");
  const cases = library.cases.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) &&
      (!onlyPublished || published.some((a) => a.case_id === c.id)),
  );
  return (
    <>
      <div className="section-top">
        <h1>PLL algorithms</h1>
      </div>
      <section aria-label="PLL cases">
        <div className="toolbar">
          <label className="search">
            <span className="sr-only">Search PLL cases</span>
            <input
              type="search"
              placeholder="Search cases"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={onlyPublished}
              onChange={(e) => setOnlyPublished(e.target.checked)}
            />{" "}
            Published only
          </label>
          <span className="muted">{cases.length} cases</span>
        </div>
        <div className="case-grid">
          {cases.map((c) => {
            const count = published.filter((a) => a.case_id === c.id).length;
            return (
              <Link className="case-card" key={c.id} to={`${caseBasePath}/${c.slug}`}>
                <div className="case-card-body">
                  <h3>{c.name}</h3>
                  <p>
                    {count
                      ? `${count} published algorithm${count === 1 ? "" : "s"}`
                      : "No published algorithms"}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
        {!cases.length && (
          <p className="empty">
            No cases match.
          </p>
        )}
      </section>
    </>
  );
}

function Attribution({ revisionId }) {
  const [state, setState] = useState({ open: false, rows: [], error: "" });
  async function load() {
    setState({ ...state, open: !state.open });
    if (state.open || state.rows.length) return;
    try {
      const rows = await revisionSources(revisionId);
      setState({ open: true, rows, error: "" });
    } catch (e) {
      setState({ open: true, rows: [], error: e.message });
    }
  }
  return (
    <div>
      <button className="text-button" onClick={load} aria-expanded={state.open}>
        Sources & licensing
      </button>
      {state.open && (
        <div>
          {state.error && <p role="alert">{state.error}</p>}
          {state.rows.map((row, i) => (
            <p key={i}>
              {row.sources?.url && /^https?:\/\//.test(row.sources.url) ? (
                <a href={row.sources.url} target="_blank" rel="noreferrer">
                  {row.sources.title}
                </a>
              ) : (
                row.sources?.title
              )}
              <br />
              {row.attribution_text}
              <br />
              <small>
                License: {row.sources?.license_identifier}
              </small>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export function CaseDetail({ library, caseBasePath = "/cases" }) {
  const { slug } = useParams();
  const [copied, setCopied] = useState("");
  const selected = library.cases.find((c) => c.slug === slug);
  if (!selected)
    return (
      <section className="entry">
        <h1>Case not found</h1>
        <Link to={caseBasePath}>Back to PLL</Link>
      </section>
    );
  const algorithms = library.algorithms.filter(
    (a) => a.case_id === selected.id && a.status === "published",
  );
  const first = algorithms.find((a) => a.status === "published");
  const firstRevision =
    first &&
    library.revisions.find(
      (r) =>
        r.algorithm_id === first.id &&
        r.revision_number === first.current_revision_number,
    );
  const definition = firstRevision
    ? library.definitions.find((d) => d.id === firstRevision.case_definition_id)
    : library.definitions.find((d) => d.case_id === selected.id);
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("Copied to clipboard.");
    } catch {
      setCopied("Clipboard unavailable. Select and copy the sequence below.");
    }
  }
  return (
    <>
      <div className="section-top">
        <div>
          <h1>{selected.name}</h1>
        </div>
      </div>
      <div className="detail-grid">
        <section className="preview-panel">
          <h2>Preview</h2>
          {definition ? (
            <>
              <PuzzlePlayer
                setup={definition.setup_alg}
                alg={
                  firstRevision
                    ? [
                        firstRevision.pre_auf,
                        firstRevision.notation,
                        firstRevision.post_auf,
                      ]
                        .filter(Boolean)
                        .join(" ")
                    : ""
                }
              />
            </>
          ) : (
            <p className="empty">
              Preview unavailable: no case definition.
            </p>
          )}
        </section>
      </div>
      <section className="stack">
        <h2>
          Algorithms{" "}
          <span className="muted">
            ({algorithms.filter((a) => a.status === "published").length})
          </span>
        </h2>
        {algorithms.map((a) => {
          const revisions = library.revisions.filter(
            (r) => r.algorithm_id === a.id,
          );
          const current = revisions.find(
            (r) => r.revision_number === a.current_revision_number,
          );
          if (!current) return null;
          const contributor = library.profiles.find(
            (p) => p.id === current.contributor_id,
          );
          return (
            <article className="entry" key={a.id}>
              <span
                className="muted"
              >
                {a.status === "published"
                  ? "Published"
                  : "Withdrawn"}
              </span>
              <p className="notation sequence">
                {current.pre_auf && <small>Pre: {current.pre_auf} · </small>}
                {current.normalized_notation}
                {current.post_auf && <small> · Post: {current.post_auf}</small>}
              </p>
              <p>{current.notes}</p>
              <p className="muted">
                Contributed by{" "}
                {contributor?.display_name || "Former contributor"} · revision{" "}
                {current.revision_number} ·{" "}
                {new Date(current.published_at).toLocaleDateString()}
              </p>
              {a.withdrawal_reason && (
                <p>Withdrawal reason: {a.withdrawal_reason}</p>
              )}
              <div className="actions">
                <button
                  onClick={() =>
                    copy(
                      [
                        current.pre_auf,
                        current.normalized_notation,
                        current.post_auf,
                      ]
                        .filter(Boolean)
                        .join(" "),
                    )
                  }
                >
                  Copy sequence
                </button>
              </div>
              <Attribution revisionId={current.id} />
              <details>
                <summary>Revision history</summary>
                {revisions.map((r) => (
                  <p key={r.id}>
                    <strong>v{r.revision_number}</strong> ·{" "}
                    {new Date(r.published_at).toLocaleDateString()}
                    <br />
                    <code>{r.normalized_notation}</code>
                    <br />
                    {r.notes}
                  </p>
                ))}
              </details>
            </article>
          );
        })}
        {!algorithms.length && (
          <p className="empty">
            No published algorithms.
          </p>
        )}
        <p role="status">{copied}</p>
      </section>
    </>
  );
}
