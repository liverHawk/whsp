import type { IncomingMessage, ServerResponse } from "node:http";
import { createRequestListener } from "remix/node-fetch-server";

import { router } from "../app/router.ts";

const listener = createRequestListener(router.fetch, {
  trustProxy: true,
});

function resolveTargetUrl(rawUrl: string | undefined): string {
  const url = new URL(rawUrl ?? "/sh/live", "http://localhost");
  if (url.pathname.startsWith("/sh/live")) {
    return `${url.pathname}${url.search}`;
  }

  const eventId = url.searchParams.get("eventId");
  if (eventId) {
    url.searchParams.delete("eventId");
    const search = url.searchParams.toString();
    return `/sh/live/${encodeURIComponent(eventId)}${search ? `?${search}` : ""}`;
  }

  return "/sh/live";
}

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  req.url = resolveTargetUrl(req.url);
  listener(req, res);
}
