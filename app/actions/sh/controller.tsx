import { createController } from "remix/router";

import { routes } from "../../routes.ts";
import { IndexPage } from "./index.tsx";
import { ShowPage } from "./show.tsx";

export default createController(routes.sh, {
  actions: {
    index(context) {
      return context.render(<IndexPage />);
    },
    show(context) {
      let { season } = context.params;
      return context.render(<ShowPage season={season} />);
    },
  },
});
