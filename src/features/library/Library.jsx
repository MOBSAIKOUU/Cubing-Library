import { useState } from "react";
import { Link, useParams } from "react-router";
import PuzzlePlayer from "../../components/PuzzlePlayer.jsx";
import { supabase, unwrap } from "../../lib/supabase.js";

export function Library({ library }) {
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
      <div className="breadcrumb">
        Library <span>/</span> 3×3×3 <span>/</span> CFOP
      </div>
      <section className="hero">
        <div>
          <span className="eyebrow">THE LAST LAYER. A SHARED FOUNDATION.</span>
          <h1>
            PLL algorithms<span className="title-mark">.</span>
          </h1>
          <p>
            Find your next algorithm. Understand the case.
            <br />
            Build a collection the community can trust.
          </p>
          <div className="tags">
            <span>3×3×3</span>
            <span>CFOP</span>
            <span>21 cases</span>
          </div>
        </div>
        <div className="hero-cube" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} className={`tile tile-${i}`} />
          ))}
        </div>
      </section>
      <div className="stats">
        <div>
          <strong>{library.cases.length}</strong>
          <span>PLL cases</span>
        </div>
        <div>
          <strong>{published.length}</strong>
          <span>Published algorithms</span>
        </div>
        <div>
          <strong>
            {new Set(library.definitions.map((d) => d.case_id)).size}
          </strong>
          <span>Cases ready for validation</span>
        </div>
        <div>
          <span className="shield">✓</span>
          <span>
            Independent review
            <br />
            before publication
          </span>
        </div>
      </div>
      {library.demo && (
        <p className="notice">
          <strong>Local development mode.</strong> Explore the case catalog and
          T-perm validator. No algorithms are presented as community verified.
          Connect Supabase to enable contributions.
        </p>
      )}
      <section className="catalog">
        <div className="section-top">
          <div>
            <h2>The PLL collection</h2>
            <p className="muted">Permutation of the last layer</p>
          </div>
          <Link className="button primary" to="/submit">
            Contribute an algorithm
          </Link>
        </div>
        <div className="toolbar">
          <label className="search">
            <span className="sr-only">Search PLL cases</span>
            <input
              type="search"
              placeholder="Search cases…"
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
            const ready = library.definitions.some((d) => d.case_id === c.id);
            return (
              <Link className="case-card" key={c.id} to={`/cases/${c.slug}`}>
                <div className="case-icon" aria-hidden="true">
                  {c.name.split("-")[0]}
                </div>
                <div className="case-card-body">
                  <h3>{c.name}</h3>
                  <p>
                    {count
                      ? `${count} published algorithm${count === 1 ? "" : "s"}`
                      : "Awaiting contributions"}
                  </p>
                </div>
                <span className={`badge ${count ? "green" : ""}`}>
                  {count
                    ? "Reviewed"
                    : ready
                      ? "Definition ready"
                      : "Awaiting curation"}
                </span>
              </Link>
            );
          })}
        </div>
        {!cases.length && (
          <p className="empty">
            No cases match. Try another search or turn off the published filter.
          </p>
        )}
      </section>
      <section className="contribute-banner">
        <div>
          <h2>Good algorithms deserve good provenance.</h2>
          <p>
            Every published entry records its contributor, source, validation,
            and review.
          </p>
        </div>
        <Link to="/about">How verification works</Link>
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
      const rows = unwrap(
        await supabase
          .from("revision_sources")
          .select("attribution_text,sources(title,url,license_identifier)")
          .eq("revision_id", revisionId),
      );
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
                License / permission: {row.sources?.license_identifier}
              </small>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export function CaseDetail({ library }) {
  const { slug } = useParams();
  const [copied, setCopied] = useState("");
  const selected = library.cases.find((c) => c.slug === slug);
  if (!selected)
    return (
      <section className="panel">
        <h1>Case not found</h1>
        <Link to="/">Back to collection</Link>
      </section>
    );
  const algorithms = library.algorithms.filter(
    (a) => a.case_id === selected.id,
  );
  const fixture = library.demo && selected.id === "T" ? library.fixture : null;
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
      <div className="breadcrumb">
        <Link to="/">PLL collection</Link>
        <span>/</span>
        {selected.name}
      </div>
      <div className="section-top">
        <div>
          <span className="eyebrow">3×3×3 / CFOP / PLL</span>
          <h1>{selected.name}</h1>
        </div>
        <Link className="button primary" to="/submit">
          Submit an algorithm
        </Link>
      </div>
      <div className="detail-grid">
        <section className="panel preview-panel">
          <h2>Explore the case</h2>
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
                    : fixture?.notation || ""
                }
              />
              <p className="muted">
                U on top · F facing you · definition v{definition.version}
              </p>
            </>
          ) : (
            <p className="empty">
              Canonical visualization is awaiting curation. No setup has been
              guessed.
            </p>
          )}
        </section>
        <section className="panel">
          <h2>Case notes</h2>
          <p>
            PLL permutes the final layer while preserving the solved first two
            layers and last-layer orientation.
          </p>
          <p>
            Each sequence must solve an independently defined case. Pre-AUF and
            post-AUF are recorded explicitly.
          </p>
          <p className="notice">
            {definition
              ? "This case has a versioned definition for automated checks."
              : "A trusted curator must add a canonical definition before submissions can be validated."}
          </p>
        </section>
      </div>
      <section className="stack">
        <h2>
          Algorithms{" "}
          <span className="muted">
            ({algorithms.filter((a) => a.status === "published").length})
          </span>
        </h2>
        {fixture && (
          <article className="panel">
            <span className="badge">Development fixture · not reviewed</span>
            <p className="notation sequence">{fixture.notation}</p>
            <p>{fixture.notes}</p>
            <button onClick={() => copy(fixture.notation)}>
              Copy sequence
            </button>
          </article>
        )}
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
            <article className="panel" key={a.id}>
              <span
                className={`badge ${a.status === "published" ? "green" : ""}`}
              >
                {a.status === "published"
                  ? "Automatically validated · independently reviewed"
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
                {a.status === "published" && (
                  <Link to={`/submit?edit=${a.id}`}>Propose a revision</Link>
                )}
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
        {!algorithms.length && !fixture && (
          <p className="panel empty">
            No published algorithms yet. Contributions will appear after
            validation and independent review.
          </p>
        )}
        <p role="status">{copied}</p>
      </section>
    </>
  );
}
