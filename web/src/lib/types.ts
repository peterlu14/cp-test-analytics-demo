export interface LotRow {
  lot_id: string;
  wafer_id: string;
  product_code: string;
  machine_type: string;
  test_time: string;
  measurement_count: number;
  fail_count: number;
  fail_rate: number;
}

export interface SummaryRow {
  lot_id: string;
  wafer_id: string;
  product_code: string;
  test_item: string;
  unit: string;
  test_time: string;
  n: number;
  mean: number | null;
  sigma: number | null;
  cp: number | null;
  cpk: number | null;
  fail_count: number;
  fail_rate: number;
  min_value: number | null;
  max_value: number | null;
}

export interface TrendPoint {
  lot_id: string;
  wafer_id: string;
  test_time: string;
  mean: number;
  std: number;
  p5: number;
  p95: number;
  n: number;
}

export interface TrendItem {
  unit: string | null;
  min_value: number | null;
  max_value: number | null;
  series: TrendPoint[];
}

export type TrendData = Record<string, TrendItem>;

export interface WaferCell {
  dut_no: number;
  x: number;
  y: number;
  value: number;
  pass_fail: boolean;
}

export interface WaferMaps {
  lots: { lot_id: string; wafer_id: string; test_time: string }[];
  items: string[];
  maps: Record<string, WaferCell[]>;
}

export interface OverallSummary {
  total_measurements: number;
  total_fail: number;
  overall_fail_rate: number;
  min_cpk: number;
  validation_mismatches: number;
  worst_cpk: { lot_id: string; test_item: string; cpk: number; fail_rate: number }[];
}
