import { useParams } from "react-router";
import { events, areaSlug } from "./events.js";
import { EventBreadcrumbs } from "./EventBreadcrumbs.jsx";
import { EventList } from "./EventList.jsx";
import { EventAreas } from "./EventAreas.jsx";
import { AlgorithmArea } from "./AlgorithmArea.jsx";

export function EventBrowser() {
  const { eventId, area } = useParams();
  const event = events.find((event) => event.id === eventId);
  const areaName = event?.areas.find((name) => areaSlug(name) === area);
  const isInvalidRoute = (eventId && !event) || (area && !areaName);

  let content;

  if (isInvalidRoute) {
    content = <h1>Page not found</h1>;
  } else if (!event) {
    content = <EventList />;
  } else if (!area) {
    content = <EventAreas event={event} />;
  } else {
    content = <AlgorithmArea name={areaName} />;
  }

  return (
    <>
      <EventBreadcrumbs
        eventId={eventId}
        event={event}
        area={area}
        areaName={areaName}
      />
      {content}
    </>
  );
}
