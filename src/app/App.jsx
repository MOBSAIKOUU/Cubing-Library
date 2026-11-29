import { useEffect } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router";
import { PuzzleTypes } from "../features/navigation/PuzzleTypes.jsx";
import { NonWcaHome } from "../features/navigation/NonWcaHome.jsx";
import { EventBrowser } from "../features/navigation/EventBrowser.jsx";

function Home() {
  return (
    <section className="stack">
      <h1>Cubing Library</h1>
      <Link to="/puzzle-types">Browse algorithms</Link>
    </section>
  );
}

export default function App() {
  const location = useLocation();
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
            Cubing Library
          </Link>
          <nav aria-label="Main navigation">
            <NavLink
              to="/puzzle-types"
              className={
                location.pathname.startsWith("/wca") ||
                location.pathname.startsWith("/non-wca")
                  ? "active"
                  : undefined
              }
            >
              Algorithms
            </NavLink>
          </nav>
        </div>
      </header>
      <main id="main" className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/puzzle-types" element={<PuzzleTypes />} />
          <Route path="/non-wca" element={<NonWcaHome />} />
          {["/wca", "/wca/:eventId", "/wca/:eventId/:area"].map((path) => (
            <Route
              key={path}
              path={path}
              element={<EventBrowser key={location.pathname} />}
            />
          ))}
          <Route
            path="*"
            element={
              <section className="stack">
                <h1>Page not found</h1>
                <Link to="/">Return to library</Link>
              </section>
            }
          />
        </Routes>
      </main>
    </>
  );
}
