import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import {
  buildCompressedAxis,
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
      ["12/21 21:00", "12/21 21:10"],
    );

    // Spanning across multiple 10-minute intervals
    const start = Date.parse("2026-12-21T21:03:00+09:00");
    const end = Date.parse("2026-12-21T21:42:00+09:00");
    const multi = computeTenMinuteAxis([start, end]);
    assert.deepEqual(
      multi.xTicks.map((t) => t.label),
      ["12/21 21:00", "12/21 21:10", "12/21 21:20", "12/21 21:30", "12/21 21:40", "12/21 21:50"],
    );
  });

  it("handles midnight rollover and thins long ranges while keeping 10-minute boundaries", () => {
    const beforeMidnight = Date.parse("2026-12-21T23:52:00+09:00");
    const afterMidnight = Date.parse("2026-12-22T00:08:00+09:00");
    const rollover = computeTenMinuteAxis([beforeMidnight, afterMidnight]);
    assert.deepEqual(
      rollover.xTicks.map((t) => t.label),
      ["12/21 23:50", "12/22 00:00", "12/22 00:10"],
    );

    // 3 hours -> 19 ten-minute boundaries -> thinned to <= 10 ticks, always including last tick
    const longStart = Date.parse("2026-12-21T18:00:00+09:00");
    const longEnd = Date.parse("2026-12-21T21:00:00+09:00");
    const thinned = computeTenMinuteAxis([longStart, longEnd], 9);
    assert.equal(thinned.xTicks[0].label, "12/21 18:00");
    assert.equal(thinned.xTicks[thinned.xTicks.length - 1].label, "12/21 21:00");
    assert.ok(thinned.xTicks.length <= 10);
    for (const tick of thinned.xTicks) {
      assert.equal(tick.timestamp % TEN_MINUTES_MS, 0);
    }

    // 21:50 -> 07:20 (58 ten-minute ticks, step = 7) would otherwise place 07:10 and 07:20 right next to each other
    const overnightStart = Date.parse("2026-12-21T21:50:00+09:00");
    const overnightEnd = Date.parse("2026-12-22T07:20:00+09:00");
    const overnight = computeTenMinuteAxis([overnightStart, overnightEnd], 9);
    assert.equal(overnight.xTicks[0].label, "12/21 21:50");
    assert.equal(overnight.xTicks[overnight.xTicks.length - 1].label, "12/22 07:20");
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

  it("compresses long idle gaps even when the score jumps after the gap", () => {
    const t0 = Date.parse("2026-12-22T10:00:00+09:00");
    const points = [
      { timestamp: t0, label: "10:00", scores: { 1: 100 } },
      // 5 hours with no recorded changes, followed by a jump at 15:00
      { timestamp: t0 + 5 * 60 * 60 * 1000, label: "15:00", scores: { 1: 300 } },
      // 10 minutes with active change
      { timestamp: t0 + 5 * 60 * 60 * 1000 + 10 * 60 * 1000, label: "15:10", scores: { 1: 500 } },
      // another 10 minutes with active change
      { timestamp: t0 + 5 * 60 * 60 * 1000 + 20 * 60 * 1000, label: "15:20", scores: { 1: 900 } },
    ];

    const axis = buildCompressedAxis(points, [1], 58, 780);
    assert.equal(axis.compressedRanges.length, 1);
    assert.equal(axis.compressedRanges[0].startIdx, 0);
    assert.equal(axis.compressedRanges[0].endIdx, 1);
    assert.equal(axis.compressedRanges[0].minutes, 300);

    const flatWidth = axis.xCoords[1] - axis.xCoords[0];
    const activeWidth = axis.xCoords[3] - axis.xCoords[1];
    assert.ok(activeWidth > flatWidth * 2);
    assert.equal(axis.xCoords[0], 58);
    assert.equal(Math.round(axis.xCoords[3]), 58 + 780);
  });
});
