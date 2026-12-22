import { clientEntry, on, type Handle } from "remix/component";
import type { ScoreHistorySnapshot } from "../types.ts";
import {
  buildCompressedAxis,
  computeTenMinuteAxis,
  formatJSTDateTimeShort,
  resolveRoomColor,
  shortenName,
  shouldFlipTooltipRight,
  shouldShowPlotDot,
} from "./scoreTrendUtils.ts";

export interface ScoreTrendRankingItem {
  readonly room_id: number;
  readonly rank: number;
  readonly score: number;
  readonly room: { readonly name: string };
}

export interface ScoreTrendChartProps {
  history: readonly ScoreHistorySnapshot[];
  rankingList: readonly ScoreTrendRankingItem[];
  lastUpdatedLabel: string;
  currentUnchangedMinutes?: number;
  changePointCount?: number;
  isFinalResult?: boolean;
}

type TimeWindow = "all" | "15m" | "30m" | "60m";

interface ChartPoint {
  time: string;
  timestamp: number;
  unchangedMinutes: number;
  scores: Record<number, number>;
}

function formatYAxis(value: number): string {
  if (value === 0) return "0";
  if (value >= 10000) {
    const man = value / 10000;
    return Number.isInteger(man) ? `${man}万` : `${man.toFixed(1)}万`;
  }
  return value.toLocaleString("ja-JP");
}

export function ScoreTrendChartView(handle: Handle<ScoreTrendChartProps>) {
  const getRoomIdsKey = (list: readonly ScoreTrendRankingItem[]) =>
    list
      .map((r) => r.room_id)
      .sort((a, b) => a - b)
      .join(",");

  let lastRoomIdsKey = getRoomIdsKey(handle.props.rankingList);
  let selectedRoomIds: number[] = handle.props.rankingList.slice(0, 5).map((r) => r.room_id);
  let timeWindow: TimeWindow = "all";
  let zoomYAxis = true;
  let compressFlat = true;
  let hoveredIndex: number | null = null;

    return () => {
      const {
        history,
        rankingList,
        lastUpdatedLabel,
        currentUnchangedMinutes = 1,
        changePointCount,
        isFinalResult = true,
      } = handle.props;

      const currentRoomIdsKey = getRoomIdsKey(rankingList);
      if (currentRoomIdsKey !== lastRoomIdsKey) {
        lastRoomIdsKey = currentRoomIdsKey;
        selectedRoomIds = rankingList.slice(0, 5).map((r) => r.room_id);
        hoveredIndex = null;
      }

      const roomColorMap: Record<number, string> = {};
      rankingList.forEach((item, index) => {
        roomColorMap[item.room_id] = resolveRoomColor(item.room.name, index);
      });

      const sortedHistory = [...history].sort((a, b) => a.timestamp - b.timestamp);
      const anchorTs =
        sortedHistory.length > 0 ? sortedHistory[sortedHistory.length - 1].timestamp : Date.now();

      let windowSnapshots = sortedHistory;
      if (timeWindow === "15m") {
        windowSnapshots = sortedHistory.filter((p) => anchorTs - p.timestamp <= 15 * 60 * 1000);
      } else if (timeWindow === "30m") {
        windowSnapshots = sortedHistory.filter((p) => anchorTs - p.timestamp <= 30 * 60 * 1000);
      } else if (timeWindow === "60m") {
        windowSnapshots = sortedHistory.filter((p) => anchorTs - p.timestamp <= 60 * 60 * 1000);
      }
      if (windowSnapshots.length === 0 && sortedHistory.length > 0) {
        windowSnapshots = [sortedHistory[sortedHistory.length - 1]];
      }

      const seenTimes = new Set<string>();
      const chartData: ChartPoint[] = [];
      const pushPoint = (
        timestamp: number,
        unchangedMinutes: number,
        snapshotScores: Readonly<Record<string, number>>,
        forcePush = false,
      ) => {
        const timeStr = formatJSTDateTimeShort(timestamp);
        if (!forcePush && seenTimes.has(timeStr)) return;
        seenTimes.add(timeStr);

        const scores: Record<number, number> = {};
        rankingList.forEach((item) => {
          const val = snapshotScores[item.room_id];
          if (typeof val === "number") {
            scores[item.room_id] = val;
          }
        });

        chartData.push({
          time: timeStr,
          timestamp,
          unchangedMinutes,
          scores,
        });
      };

      windowSnapshots.forEach((snapshot, idx) => {
        const isLast = idx === windowSnapshots.length - 1;
        const nextSnapshot = isLast ? undefined : windowSnapshots[idx + 1];
        pushPoint(
          snapshot.timestamp,
          snapshot.unchangedMinutes || 1,
          snapshot.scores,
          isLast,
        );

        // Anchor the flat plateau right up to lastCheckedTimestamp so the next jump
        // looks like a sharp rise rather than a gradual ramp across the idle gap.
        // Guard against out-of-order timestamps by requiring lastCheckedTs < nextSnapshot.timestamp.
        const lastCheckedTs = snapshot.lastCheckedTimestamp;
        if (
          typeof lastCheckedTs === "number" &&
          lastCheckedTs > snapshot.timestamp &&
          lastCheckedTs - snapshot.timestamp >= 60_000 &&
          (!nextSnapshot || lastCheckedTs < nextSnapshot.timestamp)
        ) {
          pushPoint(
            lastCheckedTs,
            snapshot.unchangedMinutes || 1,
            snapshot.scores,
            true,
          );
        }
      });

      chartData.sort((a, b) => a.timestamp - b.timestamp);

      let hasScoreVariation = false;
      if (chartData.length > 1) {
        outer: for (const roomId of selectedRoomIds) {
          const firstVal = chartData[0].scores[roomId];
          for (let i = 1; i < chartData.length; i++) {
            if (chartData[i].scores[roomId] !== firstVal) {
              hasScoreVariation = true;
              break outer;
            }
          }
        }
      }

      let yMin = 0;
      let yMax = 100000;
      {
        let min = Infinity;
        let max = -Infinity;
        chartData.forEach((pt) => {
          selectedRoomIds.forEach((roomId) => {
            const val = pt.scores[roomId];
            if (typeof val === "number") {
              if (val < min) min = val;
              if (val > max) max = val;
            }
          });
        });

        if (min !== Infinity && max !== -Infinity) {
          if (!zoomYAxis) {
            yMin = 0;
            yMax = Math.max(1000, Math.ceil((max * 1.08) / 1000) * 1000);
          } else {
            const span = max - min;
            const padding =
              span === 0
                ? Math.max(2000, Math.round(max * 0.05))
                : Math.max(300, Math.round(span * 0.08));
            yMin = Math.max(0, Math.floor((min - padding) / 100) * 100);
            yMax = Math.ceil((max + padding) / 100) * 100;
            if (yMax <= yMin) yMax = yMin + 1000;
          }
        }
      }

      const rank1Item = rankingList.find((r) => r.rank === 1);
      const rank2Item = rankingList.find((r) => r.rank === 2);
      const rank3Item = rankingList.find((r) => r.rank === 3);
      const rank4Item = rankingList.find((r) => r.rank === 4);

      const is1v2Selected = Boolean(
        rank1Item &&
        rank2Item &&
        selectedRoomIds.length === 2 &&
        selectedRoomIds.includes(rank1Item.room_id) &&
        selectedRoomIds.includes(rank2Item.room_id),
      );
      const is3v4Selected = Boolean(
        rank3Item &&
        rank4Item &&
        selectedRoomIds.length === 2 &&
        selectedRoomIds.includes(rank3Item.room_id) &&
        selectedRoomIds.includes(rank4Item.room_id),
      );
      const isTop3Selected =
        selectedRoomIds.length === 3 &&
        rankingList.slice(0, 3).every((r) => selectedRoomIds.includes(r.room_id));
      const isAllSelected = selectedRoomIds.length === rankingList.length;

      const latestSnapshot = sortedHistory[sortedHistory.length - 1];
      const unchangedMin = latestSnapshot?.unchangedMinutes || currentUnchangedMinutes;

      // SVG geometry
      const width = 860;
      const height = 270;
      const padLeft = 58;
      const padRight = 22;
      const padTop = 18;
      const padBottom = 36;
      const plotW = width - padLeft - padRight;
      const plotH = height - padTop - padBottom;

      const tenMinuteAxis = computeTenMinuteAxis(chartData.map((pt) => pt.timestamp));
      const compressedAxis = buildCompressedAxis(
        chartData.map((pt) => ({ timestamp: pt.timestamp, label: pt.time, scores: pt.scores })),
        selectedRoomIds,
        padLeft,
        plotW,
      );

      const getXByTs = (timestamp: number) => {
        const ratio =
          (timestamp - tenMinuteAxis.xMinTs) /
          Math.max(1, tenMinuteAxis.xMaxTs - tenMinuteAxis.xMinTs);
        return padLeft + ratio * plotW;
      };

      const getX = (index: number) => {
        if (chartData.length === 0) return padLeft + plotW / 2;
        if (compressFlat) {
          return compressedAxis.xCoords[index] ?? padLeft + plotW / 2;
        }
        return getXByTs(chartData[index].timestamp);
      };

      const renderedTicks = compressFlat
        ? compressedAxis.xTicks
        : tenMinuteAxis.xTicks.map((tick) => ({
            x: getXByTs(tick.timestamp),
            label: tick.label,
            key: String(tick.timestamp),
          }));
      const compressedRanges = compressFlat ? compressedAxis.compressedRanges : [];

      const getY = (value: number) => {
        const ratio = (value - yMin) / Math.max(1, yMax - yMin);
        return padTop + plotH - ratio * plotH;
      };

      // Y ticks (4 intervals -> 5 ticks)
      const yTickCount = 4;
      const yTicks: number[] = [];
      for (let i = 0; i <= yTickCount; i++) {
        yTicks.push(yMin + ((yMax - yMin) * i) / yTickCount);
      }

      const activeRooms = rankingList.filter((item) => selectedRoomIds.includes(item.room_id));
      const safeHoveredIndex =
        hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < chartData.length
          ? hoveredIndex
          : null;
      const hoveredPoint = safeHoveredIndex !== null ? chartData[safeHoveredIndex] : null;

      return (
        <section id="score-trend-chart-section" className="sh-chart-card">
          {/* Header Row */}
          <div className="sh-chart-header">
            <div className="sh-chart-title-wrap">
              <div className="sh-chart-icon-box" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                  <polyline points="16 7 22 7 22 13" />
                </svg>
              </div>
              <div>
                <div className="sh-chart-title-row">
                  <h2 className="sh-chart-title">スコア推移グラフ</h2>
                  {isFinalResult && <span className="sh-chart-badge is-final">最終確定推移</span>}
                  <span className="sh-chart-badge is-neutral">折れ線型 (JST)</span>
                  {hasScoreVariation ? (
                    <span className="sh-chart-badge is-live">
                      <span className="sh-pulse-dot" />
                      ポイント変動あり
                    </span>
                  ) : (
                    <span className="sh-chart-badge is-flat">期間中スコア変動なし</span>
                  )}
                </div>
                <div className="sh-chart-meta">
                  <span className="sh-chart-meta-pill">現在同一スコア継続: {unchangedMin}分間</span>
                  <span className="sh-dot-sep">•</span>
                  <span>変動ポイント数: {changePointCount ?? history.length} 箇所</span>
                  <span className="sh-dot-sep">•</span>
                  <span>最新確認: {lastUpdatedLabel}</span>
                </div>
              </div>
            </div>

            <div className="sh-chart-controls">
              <button
                type="button"
                className={`sh-zoom-btn ${compressFlat ? "is-on" : ""}`}
                title="変動がない長い時間帯を詰めて見やすくします"
                mix={on("click", () => {
                  compressFlat = !compressFlat;
                  hoveredIndex = null;
                  handle.update();
                })}
              >
                {compressFlat ? "空白省略: ON" : "実時間"}
              </button>

              <button
                type="button"
                className={`sh-zoom-btn ${zoomYAxis ? "is-on" : ""}`}
                mix={on("click", () => {
                  zoomYAxis = !zoomYAxis;
                  handle.update();
                })}
              >
                <svg
                  className="sh-btn-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  <line x1="11" y1="8" x2="11" y2="14" />
                  <line x1="8" y1="11" x2="14" y2="11" />
                </svg>
                {zoomYAxis ? "変動拡大: ON" : "0起点"}
              </button>

              <div className="sh-window-group" role="group" aria-label="表示期間">
                <span className="sh-window-label">期間:</span>
                {(
                  [
                    ["all", "すべて"],
                    ["15m", "直近15分"],
                    ["30m", "直近30分"],
                    ["60m", "直近1時間"],
                  ] as const
                ).map(([win, label]) => (
                  <button
                    key={win}
                    type="button"
                    className={`sh-window-btn ${timeWindow === win ? "is-active" : ""}`}
                    mix={on("click", () => {
                      timeWindow = win;
                      hoveredIndex = null;
                      handle.update();
                    })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Preset Filter Buttons */}
          <div className="sh-chart-filters">
            <div className="sh-preset-row">
              <span className="sh-filter-label">表示対象:</span>

              <button
                type="button"
                className={`sh-preset-btn is-1v2 ${is1v2Selected ? "is-selected" : ""}`}
                mix={on("click", () => {
                  if (rank1Item && rank2Item) {
                    selectedRoomIds = [rank1Item.room_id, rank2Item.room_id];
                    zoomYAxis = true;
                    handle.update();
                  }
                })}
              >
                <span>🔥 1位 vs 2位</span>
                <span className="sh-preset-sub">（首位攻防）</span>
              </button>

              <button
                type="button"
                className={`sh-preset-btn is-3v4 ${is3v4Selected ? "is-selected" : ""}`}
                mix={on("click", () => {
                  if (rank3Item && rank4Item) {
                    selectedRoomIds = [rank3Item.room_id, rank4Item.room_id];
                    zoomYAxis = true;
                    handle.update();
                  }
                })}
              >
                <span>⚔️ 3位 vs 4位</span>
                <span className="sh-preset-sub">（表彰台争い）</span>
              </button>

              <span className="sh-v-divider" aria-hidden="true" />

              <button
                type="button"
                className={`sh-preset-btn is-neutral ${isTop3Selected ? "is-selected" : ""}`}
                mix={on("click", () => {
                  selectedRoomIds = rankingList.slice(0, 3).map((r) => r.room_id);
                  handle.update();
                })}
              >
                上位3名
              </button>

              <button
                type="button"
                className={`sh-preset-btn is-neutral ${isAllSelected ? "is-selected" : ""}`}
                mix={on("click", () => {
                  selectedRoomIds = rankingList.map((r) => r.room_id);
                  handle.update();
                })}
              >
                全員
              </button>
            </div>

            {/* Individual Room Chips */}
            <div className="sh-room-chips">
              {rankingList.map((item) => {
                const isSelected = selectedRoomIds.includes(item.room_id);
                const color = roomColorMap[item.room_id] || "#64748b";
                return (
                  <button
                    key={item.room_id}
                    type="button"
                    className={`sh-room-chip ${isSelected ? "is-selected" : ""}`}
                    style={
                      isSelected
                        ? {
                            borderColor: `${color}88`,
                            backgroundColor: `${color}1a`,
                            color: "var(--sh-text)",
                          }
                        : undefined
                    }
                    mix={on("click", () => {
                      if (selectedRoomIds.includes(item.room_id)) {
                        selectedRoomIds = selectedRoomIds.filter((id) => id !== item.room_id);
                      } else {
                        selectedRoomIds = [...selectedRoomIds, item.room_id];
                      }
                      handle.update();
                    })}
                  >
                    <span className="sh-room-dot" style={{ backgroundColor: color }} />
                    <span className="sh-room-chip-rank">{item.rank}位</span>
                    <span className="sh-room-chip-name">{shortenName(item.room.name)}</span>
                    {isSelected && (
                      <span className="sh-room-chip-check" style={{ color }}>
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* VS Match Banner */}
          {((is1v2Selected && rank1Item && rank2Item) ||
            (is3v4Selected && rank3Item && rank4Item)) && (
            <div className={`sh-vs-banner ${is1v2Selected ? "is-1v2" : "is-3v4"}`}>
              <span className="sh-vs-title">
                {is1v2Selected ? "1位 vs 2位（首位攻防戦）" : "3位 vs 4位（表彰台ボーダー攻防戦）"}
              </span>
              <span className="sh-vs-diff">
                最終スコア差:{" "}
                <strong>
                  {(is1v2Selected
                    ? rank1Item!.score - rank2Item!.score
                    : rank3Item!.score - rank4Item!.score
                  ).toLocaleString("ja-JP")}{" "}
                  pt
                </strong>
              </span>
            </div>
          )}

          {/* SVG Line Chart */}
          <div className="sh-chart-canvas-wrap">
            {chartData.length === 0 || activeRooms.length === 0 ? (
              <div className="sh-chart-empty">
                {activeRooms.length === 0
                  ? "表示するメンバーを1名以上選択してください"
                  : "グラフデータがありません"}
              </div>
            ) : (
              <div className="sh-chart-svg-shell">
                <svg
                  key={`${compressFlat ? "compressed" : "realtime"}-${timeWindow}`}
                  className="sh-chart-svg"
                  viewBox={`0 0 ${width} ${height}`}
                  role="img"
                  aria-label="スコア推移折れ線グラフ"
                  mix={on("mouseleave", () => {
                    if (hoveredIndex !== null) {
                      hoveredIndex = null;
                      handle.update();
                    }
                  })}
                >
                  {/* Horizontal Grid Lines & Y Labels */}
                  {yTicks.map((val, i) => {
                    const y = getY(val);
                    return (
                      <g key={i}>
                        <line
                          x1={padLeft}
                          y1={y}
                          x2={width - padRight}
                          y2={y}
                          className="sh-chart-grid-line"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                        <text
                          x={padLeft - 8}
                          y={y + 4}
                          textAnchor="end"
                          fontSize="11"
                          className="sh-chart-axis-text"
                        >
                          {formatYAxis(val)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Compressed Flat Intervals */}
                  {compressedRanges.map((range) => {
                    const midX = (range.xStart + range.xEnd) / 2;
                    return (
                      <g key={`${range.startIdx}-${range.endIdx}`} aria-hidden="true">
                        <rect
                          x={range.xStart}
                          y={padTop}
                          width={Math.max(2, range.xEnd - range.xStart)}
                          height={plotH}
                          fill="rgba(148, 163, 184, 0.12)"
                        />
                        <line
                          x1={midX}
                          y1={padTop}
                          x2={midX}
                          y2={padTop + plotH}
                          stroke="#94a3b8"
                          strokeOpacity="0.45"
                          strokeDasharray="2 4"
                          strokeWidth="1"
                        />
                        <text
                          x={midX}
                          y={padTop + 12}
                          textAnchor="middle"
                          fontSize="10"
                          className="sh-chart-axis-text"
                        >
                          ⋯
                        </text>
                      </g>
                    );
                  })}

                  {/* X Axis Baseline & Labels */}
                  <line
                    x1={padLeft}
                    y1={padTop + plotH}
                    x2={width - padRight}
                    y2={padTop + plotH}
                    className="sh-chart-axis-line"
                    strokeWidth="1"
                  />
                  {renderedTicks.map((tick) => (
                    <g key={tick.key}>
                      <line
                        x1={tick.x}
                        y1={padTop + plotH}
                        x2={tick.x}
                        y2={padTop + plotH + 4}
                        className="sh-chart-axis-line"
                        strokeWidth="1"
                      />
                      <text
                        x={tick.x}
                        y={height - 12}
                        textAnchor="middle"
                        fontSize="11"
                        className="sh-chart-axis-text"
                      >
                        {tick.label}
                      </text>
                    </g>
                  ))}

                  {/* Hover Guide Line */}
                  {safeHoveredIndex !== null && (
                    <line
                      x1={getX(safeHoveredIndex)}
                      y1={padTop}
                      x2={getX(safeHoveredIndex)}
                      y2={padTop + plotH}
                      stroke="#94a3b8"
                      strokeDasharray="4 3"
                      strokeWidth="1.2"
                    />
                  )}

                  {/* Series Lines & Dots (draw lower ranks first so rank 1 sits on top) */}
                  {[...activeRooms].reverse().map((room) => {
                    const color = roomColorMap[room.room_id] || "#6366f1";
                    const coords: Array<{ x: number; y: number; idx: number; score: number }> = [];
                    chartData.forEach((pt, idx) => {
                      const score = pt.scores[room.room_id];
                      if (typeof score === "number") {
                        coords.push({ x: getX(idx), y: getY(score), idx, score });
                      }
                    });
                    if (coords.length === 0) return null;

                    const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(" ");
                    return (
                      <g key={room.room_id}>
                        <polyline
                          fill="none"
                          stroke={color}
                          strokeWidth={room.rank === 1 ? "2.6" : "2.1"}
                          strokeLinejoin="round"
                          strokeLinecap="round"
                          points={polylinePoints}
                        />
                        {coords.map((c, i) => {
                          const isHovered = safeHoveredIndex === c.idx;
                          if (!shouldShowPlotDot(coords, i, isHovered)) return null;
                          return (
                            <circle
                              key={c.idx}
                              cx={c.x}
                              cy={c.y}
                              r={isHovered ? 5 : 3.2}
                              fill={color}
                              stroke="#ffffff"
                              strokeWidth={isHovered ? 2 : 1.2}
                            />
                          );
                        })}
                      </g>
                    );
                  })}

                  {/* Invisible Hover Columns */}
                  {chartData.map((pt, idx) => {
                    const x = getX(idx);
                    const prevX = idx > 0 ? getX(idx - 1) : null;
                    const nextX = idx < chartData.length - 1 ? getX(idx + 1) : null;
                    const rectX = prevX !== null ? (prevX + x) / 2 : padLeft;
                    const rectEnd = nextX !== null ? (x + nextX) / 2 : width - padRight;
                    const rectW = Math.max(4, rectEnd - rectX);
                    return (
                      <rect
                        key={pt.timestamp}
                        x={rectX}
                        y={padTop}
                        width={Math.max(4, rectW)}
                        height={plotH}
                        fill="transparent"
                        mix={on("mouseenter", () => {
                          if (hoveredIndex !== idx) {
                            hoveredIndex = idx;
                            handle.update();
                          }
                        })}
                      />
                    );
                  })}
                </svg>

                {/* Tooltip */}
                {hoveredPoint && safeHoveredIndex !== null && (() => {
                  const hoveredX = getX(safeHoveredIndex);
                  const flipRight = shouldFlipTooltipRight(hoveredX, padLeft, plotW);
                  return (
                    <div
                      className="sh-chart-tooltip"
                      style={{
                        left: flipRight
                          ? "auto"
                          : `${Math.min(72, Math.max(6, (hoveredX / width) * 100 + 2))}%`,
                        right: flipRight
                          ? `${Math.min(72, Math.max(6, ((width - hoveredX) / width) * 100 + 2))}%`
                          : "auto",
                      }}
                    >
                      <div className="sh-tooltip-time">{hoveredPoint.time} (JST)</div>
                      <div className="sh-tooltip-list">
                        {activeRooms.map((room) => {
                          const score = hoveredPoint.scores[room.room_id];
                          if (typeof score !== "number") return null;
                          return (
                            <div key={room.room_id} className="sh-tooltip-row">
                              <span className="sh-tooltip-name">
                                <span
                                  className="sh-room-dot"
                                  style={{ backgroundColor: roomColorMap[room.room_id] }}
                                />
                                {shortenName(room.room.name)}
                              </span>
                              <span className="sh-tooltip-val">
                                {score.toLocaleString("ja-JP")} pt
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Legend */}
            {activeRooms.length > 0 && (
              <div className="sh-chart-legend">
                {[...activeRooms].reverse().map((room) => {
                  const color = roomColorMap[room.room_id] || "#64748b";
                  return (
                    <span key={room.room_id} className="sh-legend-item" style={{ color }}>
                      <span className="sh-legend-line" style={{ backgroundColor: color }} />
                      {shortenName(room.room.name)}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      );
    };
}

export const ScoreTrendChart = clientEntry(
  import.meta.url,
  function ScoreTrendChart(handle: Handle<ScoreTrendChartProps>) {
    return ScoreTrendChartView(handle);
  },
);
