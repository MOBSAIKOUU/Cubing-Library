import { Link } from "react-router";

export function EventBreadcrumbs({ eventId, event, area, areaName }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <Link to="/puzzle-types">Puzzle type</Link>
      <span aria-hidden="true">/</span>
      {!eventId ? (
        <span aria-current="page">WCA</span>
      ) : (
        <Link to="/wca">WCA</Link>
      )}
      {event && (
        <>
          <span aria-hidden="true">/</span>
          {!area ? (
            <span aria-current="page">{event.name}</span>
          ) : (
            <Link to={`/wca/${event.id}`}>{event.name}</Link>
          )}
        </>
      )}
      {areaName && (
        <>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{areaName}</span>
        </>
      )}
    </nav>
  );
}
