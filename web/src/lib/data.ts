// Server-side loader for the analytics JSON. Files are copied into public/data
// by scripts/copy-data.mjs (runs on predev / prebuild), and also read here
// directly from disk for server components.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type {
  LotRow,
  OverallSummary,
  SummaryRow,
  TrendData,
  WaferMaps,
} from "./types";

const DATA_DIR = join(process.cwd(), "public", "data");

async function load<T>(name: string): Promise<T> {
  const raw = await readFile(join(DATA_DIR, `${name}.json`), "utf-8");
  return JSON.parse(raw) as T;
}

export const getSummary = () => load<OverallSummary>("summary");
export const getLots = () => load<LotRow[]>("lots");
export const getLotSummary = () => load<SummaryRow[]>("lot_summary");
export const getTrend = () => load<TrendData>("trend");
export const getWaferMaps = () => load<WaferMaps>("wafer_maps");
