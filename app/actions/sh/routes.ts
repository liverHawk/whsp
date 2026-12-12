import { get, route } from "remix/routes";

export const showroomRoutes = route({
  index: get("/"),
  show: get("/:season"),
});
