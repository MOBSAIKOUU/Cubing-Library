import { Link } from "react-router";

export function PuzzleTypes() {
  return (
    <section>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <span aria-current="page">Puzzle type</span>
      </nav>
      <h1>Puzzle type</h1>
      <div className="browse-list">
        <Link to="/wca">WCA</Link>
        <Link to="/non-wca">Non-WCA</Link>
      </div>
    </section>
  );
}
