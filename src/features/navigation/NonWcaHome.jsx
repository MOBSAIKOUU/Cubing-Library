import { Link } from "react-router";

export function NonWcaHome() {
  return (
    <section>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/puzzle-types">Puzzle type</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Non-WCA</span>
      </nav>
      <h1>Non-WCA</h1>
      <p className="empty">No puzzles available.</p>
    </section>
  );
}
