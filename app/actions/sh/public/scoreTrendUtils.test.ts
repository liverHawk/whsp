import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import {
  computeTenMinuteAxis,
  resolveRoomColor,
  ROOM_COLORS,
  shouldFlipTooltipRight,
  shouldShowPlotDot,
  TEN_MINUTES_MS,
} from "./scoreTrendUtils.ts";

describe("scoreTrendUtils", () => {
  it("computes 10-minute axis boundaries and labels", () => {
    const empty = computeTenMinuteAxis([]);
    assert.deepEqual(empty.xTicks, []);

    // Exactly on a 10-minute boundary (2026-12-21T21:00:00+09:00)
    const exactBoundary = Date.parse("2026-12-21T21:00:00+09:00");
    const single = computeTenMinuteAxis([exactBoundary]);
    assert.equal(single.xMinTs, exactBoundary);
    assert.equal(single.xMaxTs, exactBoundary + TEN_MINUTES_MS);
    assert.deepEqual(
      single.xTicks.map((t) => t.label),
      ["21:00", "21:10"],
    );

    // Spanning across multiple 10-minute intervals
    const start = Date.parse("2026-12-21T21:03:00+09:00");
    const end = Date.parse("2026-12-21T21:42:00+09:00");
    const multi = computeTenMinuteAxis([start, end]);
    assert.deepEqual(
      multi.xTicks.map((t) => t.label),
      ["21:00", "21:10", "21:20", "21:30", "21:40", "21:50"],
    );
  });

  it("handles midnight rollover and thins long ranges while keeping 10-minute boundaries", () => {
    const beforeMidnight = Date.parse("2026-12-21T23:52:00+09:00");
    const afterMidnight = Date.parse("2026-12-22T00:08:00+09:00");
    const rollover = computeTenMinuteAxis([beforeMidnight, afterMidnight]);
    assert.deepEqual(
      rollover.xTicks.map((t) => t.label),
      ["23:50", "00:00", "00:10"],
    );

    // 3 hours -> 19 ten-minute boundaries -> thinned to <= 10 ticks, always including last tick
    const longStart = Date.parse("2026-12-21T18:00:00+09:00");
    const longEnd = Date.parse("2026-12-21T21:00:00+09:00");
    const thinned = computeTenMinuteAxis([longStart, longEnd], 9);
    assert.equal(thinned.xTicks[0].label, "18:00");
    assert.equal(thinned.xTicks[thinned.xTicks.length - 1].label, "21:00");
    assert.ok(thinned.xTicks.length <= 10);
    for (const tick of thinned.xTicks) {
      assert.equal(tick.timestamp % TEN_MINUTES_MS, 0);
    }

    // 21:50 -> 07:20 (58 ten-minute ticks, step = 7) would otherwise place 07:10 and 07:20 right next to each other
    const overnightStart = Date.parse("2026-12-21T21:50:00+09:00");
    const overnightEnd = Date.parse("2026-12-22T07:20:00+09:00");
    const overnight = computeTenMinuteAxis([overnightStart, overnightEnd], 9);
    assert.equal(overnight.xTicks[0].label, "21:50");
    assert.equal(overnight.xTicks[overnight.xTicks.length - 1].label, "07:20");
    for (let i = 1; i < overnight.xTicks.length; i++) {
      const gap = overnight.xTicks[i].timestamp - overnight.xTicks[i - 1].timestamp;
      assert.ok(gap >= 30 * 60 * 1000, `Expected gap >= 30m, got ${gap / 60_000}m`);
    }
  });

  it("shows dots only at endpoints, score changes, or hover", () => {
    const coords = [
      { score: 100 }, // 0: start -> true
      { score: 100 }, // 1: unchanged -> false (unless hovered)
      { score: 150 }, // 2: changed -> true
      { score: 150 }, // 3: unchanged -> false
      { score: 150 }, // 4: end -> true
    ];

    assert.equal(shouldShowPlotDot(coords, 0, false), true);
    assert.equal(shouldShowPlotDot(coords, 1, false), false);
    assert.equal(shouldShowPlotDot(coords, 1, true), true);
    assert.equal(shouldShowPlotDot(coords, 2, false), true);
    assert.equal(shouldShowPlotDot(coords, 3, false), false);
    assert.equal(shouldShowPlotDot(coords, 4, false), true);
  });

  it("resolves iwsp member colors and falls back for unknown rooms", () => {
    assert.equal(resolveRoomColor("HANNA （WHITE SCORPION）", 0), "#E50104");
    assert.equal(resolveRoomColor("natsu (WHITE SCORPION)", 1), "#AF43C9");
    assert.equal(resolveRoomColor("UNKNOWN ROOM", 2), ROOM_COLORS[2]);
  });

  it("flips tooltip right based on time-proportional X coordinate", () => {
    const padLeft = 58;
    const plotW = 780;
    assert.equal(shouldFlipTooltipRight(padLeft + plotW * 0.5, padLeft, plotW), false);
    assert.equal(shouldFlipTooltipRight(padLeft + plotW * 0.62, padLeft, plotW), false);
    assert.equal(shouldFlipTooltipRight(padLeft + plotW * 0.63, padLeft, plotW), true);
  });
});
