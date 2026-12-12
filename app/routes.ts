import { get, route } from "remix/routes";
import { showroomRoutes } from "./actions/sh/routes.ts";

export const routes = route({
  assets: get("/assets/*path"),
  home: "/",
  iwsp: "/iwsp",
  sh: route("/sh", showroomRoutes),
});
