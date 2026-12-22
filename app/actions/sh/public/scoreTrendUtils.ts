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
  maxLabels = 9,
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
    xTicks.push({ timestamp: ts, label: formatJST(ts) });
  }

  const lastTickTs = allTicks[allTicks.length - 1];
  const prevTick = xTicks[xTicks.length - 1];
  if (prevTick?.timestamp !== lastTickTs) {
    const minGapMs = step * TEN_MINUTES_MS * 0.5;
    if (prevTick && xTicks.length > 1 && lastTickTs - prevTick.timestamp < minGapMs) {
      xTicks.pop();
    }
    xTicks.push({ timestamp: lastTickTs, label: formatJST(lastTickTs) });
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
