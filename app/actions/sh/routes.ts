import { get, route } from "remix/routes";

export const showroomRoutes = route({
  index: get("/"),
  live: get("/live"),
  liveEvent: get("/live/:eventId"),
  show: get("/:season"),
});
