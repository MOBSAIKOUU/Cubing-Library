import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router";
import { supabase, unwrap } from "../lib/supabase.js";
import { loadLibrary } from "../features/library/api.js";
import { Library, CaseDetail } from "../features/library/Library.jsx";
import Auth from "../features/auth/Auth.jsx";
import Submit from "../features/submissions/Submit.jsx";
import Queue from "../features/reviews/Queue.jsx";

function About() {
  return (
    <section className="panel narrow stack">
      <span className="eyebrow">TRUST IS A PROCESS</span>
      <h1>Built to be checked.</h1>
      <h2>1. A canonical case</h2>
      <p>
        Each case has an independently stored, versioned setup and orientation.
        A submitted algorithm never defines its own test case.
      </p>
      <h2>2. Automated validation</h2>
      <p>
        cubing.js calculates the result of applying the sequence and recorded
        AUFs. The server repeats the check against the frozen proposal.
      </p>
      <h2>3. Independent review</h2>
      <p>
        An authorized person checks the case, usefulness, source and licensing.
        Contributors cannot review their own work.
      </p>
      <h2>4. A permanent record</h2>
      <p>
        Publication creates an immutable revision with attribution. Corrections
        use new proposals; withdrawn algorithms retain their history.
      </p>
      <p className="notice">
        Current scope: 3×3 CFOP PLL. Other puzzle types and events are catalog
        foundations, not yet supported validation workflows.
      </p>
      <Link to="/submit">Make a contribution</Link>
    </section>
  );
}

export default function App() {
  const [library, setLibrary] = useState(null);
  const [error, setError] = useState("");
  const [user, setUser] = useState(null);
  const [profileId, setProfileId] = useState(null);
  const [reviewer, setReviewer] = useState(false);
  const location = useLocation();
  const refresh = useCallback(async () => {
    try {
      setLibrary(await loadLibrary());
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) setError(sessionError.message);
      else setUser(data.session?.user || null);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setUser(session?.user || null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    let active = true;
    setProfileId(null);
    setReviewer(false);
    if (!user || !supabase) return;
    (async () => {
      try {
        const suggested = /^[a-z0-9_]{3,30}$/.test(
          user.user_metadata?.username || "",
        )
          ? user.user_metadata.username
          : `cuber_${user.id.replaceAll("-", "").slice(0, 16)}`;
        let registration = await supabase.rpc("register_profile", {
          p_username: suggested,
          p_display_name: suggested,
        });
        if (registration.error?.code === "23505") {
          registration = await supabase.rpc("register_profile", {
            p_username: `cuber_${user.id.replaceAll("-", "").slice(0, 24)}`,
            p_display_name: suggested,
          });
        }
        const id = unwrap(registration);
        const roles = unwrap(
          await supabase.from("user_roles").select("role").eq("profile_id", id),
        );
        if (active) {
          setProfileId(id);
          setReviewer(
            roles.some((r) => ["reviewer", "admin"].includes(r.role)),
          );
        }
      } catch (e) {
        if (active) setError(`Profile setup: ${e.message}`);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.id]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header>
        <div className="header-inner">
          <Link className="brand" to="/">
            <span className="brand-icon" aria-hidden="true">
              ▦
            </span>
            Cubing<span>Library</span>
          </Link>
          <nav aria-label="Main navigation">
            <NavLink to="/" end>
              Library
            </NavLink>
            <NavLink to="/about">How it works</NavLink>
            {user && (
              <NavLink to="/submissions">
                {reviewer ? "Review queue" : "My submissions"}
              </NavLink>
            )}
          </nav>
          <Link className="button account" to="/auth">
            {user ? "Account" : "Sign in"}
          </Link>
        </div>
      </header>
      <main id="main" className="container">
        {error && (
          <div className="notice error" role="alert">
            {error} <button onClick={refresh}>Retry library</button>
          </div>
        )}
        {!library ? (
          <p className="empty">
            {error
              ? "The library could not load. Check the Supabase configuration and migrations."
              : "Opening the library…"}
          </p>
        ) : (
          <Routes>
            <Route path="/" element={<Library library={library} />} />
            <Route
              path="/cases/:slug"
              element={<CaseDetail key={location.pathname} library={library} />}
            />
            <Route path="/auth" element={<Auth user={user} />} />
            <Route
              path="/submit"
              element={
                <Submit
                  key={`${user?.id || "guest"}:${location.search}`}
                  library={library}
                  user={user}
                  profileId={profileId}
                />
              }
            />
            <Route
              path="/submissions"
              element={
                <Queue
                  profileId={profileId}
                  reviewer={reviewer}
                  library={library}
                  onPublished={refresh}
                />
              }
            />
            <Route path="/about" element={<About />} />
            <Route
              path="*"
              element={
                <section className="panel">
                  <h1>Page not found</h1>
                  <Link to="/">Return to library</Link>
                </section>
              }
            />
          </Routes>
        )}
      </main>
      <footer>
        <div className="container footer-inner">
          <span className="brand">▦ Cubing Library</span>
          <span>A shared reference. A stronger community.</span>
          <span>3×3 PLL · v0.1</span>
        </div>
      </footer>
    </>
  );
}
