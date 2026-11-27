import { Link, useParams } from "react-router";

// WCA event catalog: https://documents.worldcubeassociation.org/edudoc/competitor-tutorial/tutorial.pdf
const events = [
  ["333", "3x3", ["F2L", "OLL", "PLL"]],
  ["222", "2x2", ["Ortega", "CLL", "EG"]],
  ...[4, 5, 6, 7].map(n => [`${n}${n}${n}`, `${n}x${n}`, ["Reduction", "Last layer", "Parity"]]),
  ["333bf", "3x3 Blindfolded", ["Edges", "Corners"]],
  ["333fm", "3x3 Fewest Moves", ["Blockbuilding", "Insertions"]],
  ["333oh", "3x3 One-Handed", ["F2L", "OLL", "PLL"]],
  ["clock", "Clock", ["Methods"]],
  ["minx", "Megaminx", ["F2L", "Last layer"]],
  ["pyram", "Pyraminx", ["Last layer"]],
  ["skewb", "Skewb", ["Last layer"]],
  ["sq1", "Square-1", ["Cube shape", "Orientation", "Permutation", "Parity"]],
  ["444bf", "4x4 Blindfolded", ["Centers", "Edges", "Corners"]],
  ["555bf", "5x5 Blindfolded", ["Centers", "Edges", "Corners"]],
  ["333mbf", "3x3 Multi-Blind", ["Edges", "Corners"]],
].map(([id, name, areas]) => ({ id, name, areas }));
const eventOrder = ["222", "333", "444", "555", "666", "777", "333oh", "333fm", "333bf", "444bf", "555bf", "333mbf", "minx", "pyram", "skewb", "sq1", "clock"];
events.sort((a, b) => eventOrder.indexOf(a.id) - eventOrder.indexOf(b.id));
const areaSlug = name => name.toLowerCase().replaceAll(" ", "-");
export function PuzzleTypes() {
  return <section><nav className="breadcrumbs" aria-label="Breadcrumb"><span aria-current="page">Puzzle type</span></nav><h1>Puzzle type</h1><div className="browse-list">
    <Link to="/wca">WCA</Link>
    <Link to="/non-wca">Non-WCA</Link>
  </div></section>;
}
export function NonWcaHome() {
  return <section><nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/puzzle-types">Puzzle type</Link><span aria-hidden="true">/</span><span aria-current="page">Non-WCA</span></nav><h1>Non-WCA</h1><p className="empty">No puzzles available.</p></section>;
}
export function EventBrowser() {
  const { eventId, area } = useParams();
  const event = events.find(e => e.id === eventId);
  const areaName = event?.areas.find(name => areaSlug(name) === area);
  const valid = (!eventId || event) && (!area || areaName);
  return <>
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <Link to="/puzzle-types">Puzzle type</Link><span aria-hidden="true">/</span>
      {!eventId ? <span aria-current="page">WCA</span> : <Link to="/wca">WCA</Link>}
      {event && <><span aria-hidden="true">/</span>{!area ? <span aria-current="page">{event.name}</span> : <Link to={`/wca/${event.id}`}>{event.name}</Link>}</>}
      {areaName && <><span aria-hidden="true">/</span><span aria-current="page">{areaName}</span></>}
    </nav>
    {!valid ? <h1>Page not found</h1> : !event ? <section><h1>EVENTS</h1><div className="browse-list">{events.map(e => <Link key={e.id} to={`/wca/${e.id}`}>{e.name}</Link>)}</div></section>
      : !area ? <section><h1>{event.name}</h1><div className="browse-list">{event.areas.map(name => <Link key={name} to={`/wca/${event.id}/${areaSlug(name)}`}>{name}</Link>)}</div></section>
      : <section><h1>{areaName}</h1><p className="empty">No validated algorithms available.</p></section>}
  </>;
}
