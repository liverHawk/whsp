import { memberList } from "../../iwsp/public/data.ts";

export const TEN_MINUTES_MS = 10 * 60 * 1000;

const MEMBER_COLOR_MAP: Readonly<Record<string, string>> = Object.fromEntries(
  memberList.map((member) => [member.name.toUpperCase(), member.color]),
);

export const ROOM_COLORS = [
  "#6366f1", // Indigo
  "#ec4899", // Pink
  "#f59e0b", // Amber
  "#10b981", // Emerald
  "#06b6d4", // Cyan
  "#8b5cf6", // Violet
  "#f97316", // Orange
  "#14b8a6", // Teal
  "#e11d48", // Rose
  "#64748b", // Slate
] as const;

export function formatJST(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("ja-JP", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatJSTDateTimeShort(timestamp: number): string {
  return new Date(timestamp).toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function shortenName(name: string): string {
  return name.replace(/（.*）|\(.*?\)/g, "").trim();
}

export function resolveRoomColor(roomName: string, fallbackIndex: number): string {
  const memberKey = shortenName(roomName).toUpperCase();
  return MEMBER_COLOR_MAP[memberKey] ?? ROOM_COLORS[fallbackIndex % ROOM_COLORS.length];
}

export interface TenMinuteAxis {
  readonly xMinTs: number;
  readonly xMaxTs: number;
  readonly xTicks: readonly { readonly timestamp: number; readonly label: string }[];
}

export function computeTenMinuteAxis(
  timestamps: readonly number[],
  maxLabels = 7,
): TenMinuteAxis {
  if (timestamps.length === 0) {
    return { xMinTs: 0, xMaxTs: TEN_MINUTES_MS, xTicks: [] };
  }

  const firstTs = timestamps[0];
  const lastTs = timestamps[timestamps.length - 1];
  const xMinTs = Math.floor(firstTs / TEN_MINUTES_MS) * TEN_MINUTES_MS;
  let xMaxTs = Math.ceil(lastTs / TEN_MINUTES_MS) * TEN_MINUTES_MS;
  if (xMaxTs <= xMinTs) {
    xMaxTs = xMinTs + TEN_MINUTES_MS;
  }

  const allTicks: number[] = [];
  for (let ts = xMinTs; ts <= xMaxTs; ts += TEN_MINUTES_MS) {
    allTicks.push(ts);
  }

  const step = allTicks.length > maxLabels ? Math.ceil(allTicks.length / maxLabels) : 1;
  const xTicks: Array<{ timestamp: number; label: string }> = [];
  for (let i = 0; i < allTicks.length; i += step) {
    const ts = allTicks[i];
    xTicks.push({ timestamp: ts, label: formatJSTDateTimeShort(ts) });
  }

  const lastTickTs = allTicks[allTicks.length - 1];
  const prevTick = xTicks[xTicks.length - 1];
  if (prevTick?.timestamp !== lastTickTs) {
    const minGapMs = step * TEN_MINUTES_MS * 0.5;
    if (prevTick && xTicks.length > 1 && lastTickTs - prevTick.timestamp < minGapMs) {
      xTicks.pop();
    }
    xTicks.push({ timestamp: lastTickTs, label: formatJSTDateTimeShort(lastTickTs) });
  }

  return { xMinTs, xMaxTs, xTicks };
}

export function shouldShowPlotDot(
  coords: readonly { readonly score: number }[],
  index: number,
  isHovered: boolean,
): boolean {
  if (isHovered) return true;
  if (index === 0 || index === coords.length - 1) return true;
  return index > 0 && coords[index - 1].score !== coords[index].score;
}

export function shouldFlipTooltipRight(x: number, padLeft: number, plotW: number): boolean {
  return x > padLeft + plotW * 0.62;
}

export interface CompressedAxisPoint {
  readonly timestamp: number;
  readonly label: string;
  readonly scores: Readonly<Record<number, number>>;
}

export interface CompressedRange {
  readonly startIdx: number;
  readonly endIdx: number;
  readonly xStart: number;
  readonly xEnd: number;
  readonly minutes: number;
}

export interface CompressedAxis {
  readonly xCoords: readonly number[];
  readonly xTicks: readonly { readonly x: number; readonly label: string; readonly key: string }[];
  readonly compressedRanges: readonly CompressedRange[];
}

function isCompressedGap(dtMs: number, flatThresholdMs: number): boolean {
  return dtMs > flatThresholdMs;
}

export function buildCompressedAxis(
  points: readonly CompressedAxisPoint[],
  _selectedRoomIds: readonly number[],
  padLeft: number,
  plotW: number,
  flatThresholdMs = TEN_MINUTES_MS,
): CompressedAxis {
  if (points.length === 0) {
    return { xCoords: [], xTicks: [], compressedRanges: [] };
  }
  if (points.length === 1) {
    const x = padLeft + plotW / 2;
    return {
      xCoords: [x],
      xTicks: [{ x, label: points[0].label, key: `0-${points[0].timestamp}` }],
      compressedRanges: [],
    };
  }

  const weights: number[] = [];
  const compressedMeta: Array<{ idx: number; minutes: number }> = [];
  const compressedWeight = flatThresholdMs * 0.6;

  for (let i = 1; i < points.length; i++) {
    const dt = Math.max(0, points[i].timestamp - points[i - 1].timestamp);
    // Snapshots are only saved when scores change, so any gap > threshold represents idle time.
    if (isCompressedGap(dt, flatThresholdMs)) {
      weights.push(compressedWeight);
      compressedMeta.push({ idx: i, minutes: Math.round(dt / 60_000) });
    } else {
      weights.push(Math.max(dt, 60_000));
    }
  }

  const totalWeight = weights.reduce((sum, w) => sum + w, 0) || 1;
  const xCoords: number[] = [padLeft];
  let acc = 0;
  for (const w of weights) {
    acc += w;
    xCoords.push(padLeft + (acc / totalWeight) * plotW);
  }

  const compressedRanges: CompressedRange[] = compressedMeta.map(({ idx, minutes }) => ({
    startIdx: idx - 1,
    endIdx: idx,
    xStart: xCoords[idx - 1],
    xEnd: xCoords[idx],
    minutes,
  }));

  // Choose readable, non-overlapping tick labels (never overlap the last tick either).
  const minGapPx = 92;
  const lastIdx = points.length - 1;
  const lastX = xCoords[lastIdx];

  const priorityIndices = new Set<number>([0, lastIdx]);
  for (const range of compressedRanges) {
    priorityIndices.add(range.startIdx);
    priorityIndices.add(range.endIdx);
  }

  const candidateIndices: number[] = [];
  for (let i = 0; i < points.length; i++) {
    if (priorityIndices.has(i)) candidateIndices.push(i);
  }
  for (let i = 1; i < lastIdx; i++) {
    if (!priorityIndices.has(i)) candidateIndices.push(i);
  }

  const picked: Array<{ x: number; label: string; key: string; idx: number }> = [];
  const tryPick = (idx: number) => {
    const x = xCoords[idx];
    if (picked.some((t) => Math.abs(t.x - x) < minGapPx)) return;
    picked.push({ x, label: points[idx].label, key: `${idx}-${points[idx].timestamp}`, idx });
  };

  // Always reserve the start and end labels first so they never collide.
  tryPick(0);
  tryPick(lastIdx);
  for (const idx of candidateIndices) {
    if (idx === 0 || idx === lastIdx) continue;
    tryPick(idx);
  }
  picked.sort((a, b) => a.x - b.x);

  return {
    xCoords,
    xTicks: picked.map(({ x, label, key }) => ({ x, label, key })),
    compressedRanges,
  };
}
