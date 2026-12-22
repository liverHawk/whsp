import { get, route } from "remix/routes";

export const showroomRoutes = route({
  index: get("/"),
  live: get("/live"),
  liveEventStream: get("/live/:eventId/stream"),
  liveEvent: get("/live/:eventId"),
  show: get("/:season"),
});
