import { createController } from "remix/router";

import { routes } from "../../routes.ts";
import { getShArchive } from "./data/archives.ts";
import { IndexPage } from "./index.tsx";
import { ShowPage } from "./show.tsx";

export default createController(routes.sh, {
  actions: {
    index(context) {
      return context.render(<IndexPage />);
    },
    show(context) {
      let { season } = context.params;
      let archive = getShArchive(season);

      if (!archive) {
        return new Response("Archive not found", { status: 404 });
      }

      return context.render(<ShowPage archive={archive} />);
    },
  },
});
