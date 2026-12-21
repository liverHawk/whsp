import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { startLiveEventPoller } from "./livePoller.ts";

describe("startLiveEventPoller", () => {
  it("polls all configured events sequentially and stops cleanly", async () => {
    const called: string[] = [];
    const poller = startLiveEventPoller({
      intervalMs: 25,
      eventIds: ["1381", "1382"],
      pollEvent: async (eventId) => {
        called.push(eventId);
      },
    });

    await new Promise((resolve) => setTimeout(resolve, 40));
    poller.stop();
    const countAtStop = called.length;

    await new Promise((resolve) => setTimeout(resolve, 50));

    assert.ok(countAtStop >= 2);
    assert.deepEqual(called.slice(0, 2), ["1381", "1382"]);
    assert.equal(called.length, countAtStop);
  });

  it("continues polling remaining events when one event fails", async () => {
    const called: string[] = [];
    const originalError = console.error;
    console.error = () => {};

    try {
      const poller = startLiveEventPoller({
        intervalMs: 1_000,
        eventIds: ["1381", "1382"],
        pollEvent: async (eventId) => {
          called.push(eventId);
          if (eventId === "1381") {
            throw new Error("temporary error");
          }
        },
      });

      await new Promise((resolve) => setTimeout(resolve, 20));
      poller.stop();

      assert.deepEqual(called, ["1381", "1382"]);
    } finally {
      console.error = originalError;
    }
  });
});
