import { Link } from "react-router";
import { events } from "./events.js";

export function EventList() {
  return (
    <section>
      <h1>EVENTS</h1>
      <div className="browse-list">
        {events.map((event) => (
          <Link key={event.id} to={`/wca/${event.id}`}>
            {event.name}
          </Link>
        ))}
      </div>
    </section>
  );
}
