import { Link } from "react-router";
import { areaSlug } from "./events.js";

export function EventAreas({ event }) {
  return (
    <section>
      <h1>{event.name}</h1>
      <div className="browse-list">
        {event.areas.map((name) => (
          <Link key={name} to={`/wca/${event.id}/${areaSlug(name)}`}>
            {name}
          </Link>
        ))}
      </div>
    </section>
  );
}
