import type {
  EventStatusInfo,
  ScoreHistorySnapshot,
  ShowroomRankingItem,
  ShowroomRoom,
} from "../types.ts";
import { FINAL_CONFIRMED_DATA, FINAL_HISTORY_DATA } from "./finalArchive.ts";

export interface ConfirmedRankingItem extends Omit<ShowroomRankingItem, "room"> {
  readonly room: Readonly<ShowroomRoom>;
}

export interface ConfirmedRankingResponse {
  readonly total_score: number;
  readonly ranking_list: readonly ConfirmedRankingItem[];
}

export interface ConfirmedData extends Readonly<EventStatusInfo> {
  readonly data: ConfirmedRankingResponse;
  readonly lastUpdated: number;
  readonly historyCount: number;
  readonly currentUnchangedMinutes: number;
  readonly firestoreConnected: boolean;
  readonly message: string;
}

export interface ShArchive {
  readonly slug: string;
  readonly title: string;
  readonly confirmedAtLabel: string;
  readonly lastUpdatedLabel: string;
  readonly confirmedData: ConfirmedData;
  readonly historyData: readonly ScoreHistorySnapshot[];
}

export const SH_ARCHIVES: readonly ShArchive[] = [
  {
    slug: "2026-09",
    title: "SHOWROOM ギフトランキング (2026年9月)",
    confirmedAtLabel: "2026/09/24 22:01 (JST)",
    lastUpdatedLabel: "22:01:00 (JST)",
    confirmedData: FINAL_CONFIRMED_DATA,
    historyData: FINAL_HISTORY_DATA,
  },
];

export function getShArchive(season: string): ShArchive | undefined {
  return SH_ARCHIVES.find((archive) => archive.slug === season);
}
