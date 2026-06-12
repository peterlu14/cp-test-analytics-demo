"use client";

import { useMemo, useState } from "react";
import type { TrendData } from "@/lib/types";
import TrendChart, { calcSpc } from "./TrendChart";
import Select from "./Select";

export default function TrendView({ trend }: { trend: TrendData }) {
  const items = useMemo(() => Object.keys(trend), [trend]);
  const [item, setItem] = useState(items[0]);
  const data = trend[item];
  const spc = useMemo(
    () => calcSpc(data.series, data.min_value, data.max_value),
    [data]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Cross-lot trend</h1>
        <Select label="Test item" value={item} options={items} onChange={setItem} />
      </div>

      <div className="flex flex-wrap gap-3 text-sm">
        <Stat label="Spec" value={`${data.min_value ?? "—"} … ${data.max_value ?? "—"} ${data.unit ?? ""}`} />
        <Stat label="Grand mean" value={spc ? spc.grandMean.toPrecision(5) : "—"} />
        <Stat label="Cp" value={spc?.cp != null ? spc.cp.toFixed(3) : "—"} />
        <Stat
          label="Cpk"
          value={spc?.cpk != null ? spc.cpk.toFixed(3) : "—"}
          warn={spc?.cpk != null && spc.cpk < 1.0}
        />
      </div>

      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
        <TrendChart
          rows={data.series}
          item={item}
          unit={data.unit}
          specMin={data.min_value}
          specMax={data.max_value}
        />
      </div>
      <p className="text-xs text-[var(--muted)]">
        Band = ±1σ per lot · square ticks = P5/P95 · orange dotted = UCL/LCL
        (between-lot 3σ) · red dashed = spec Min/Max. Mean points turn red when
        outside control limits.
      </p>
    </div>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5">
      <span className="text-[var(--muted)]">{label}: </span>
      <span className={warn ? "font-semibold text-[#f97316]" : "font-medium"}>{value}</span>
    </div>
  );
}
