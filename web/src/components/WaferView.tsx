"use client";

import { useMemo, useState } from "react";
import type { WaferMaps } from "@/lib/types";
import WaferMapChart from "./WaferMapChart";
import Select from "./Select";

// Spec limits per item, mirrored from the synthetic spec so the heatmap can
// scale its color range to Min/Max.
const SPEC: Record<string, { min: number; max: number; unit: string }> = {
  IDDH: { min: 2.0, max: 5.0, unit: "mA" },
  IDDL: { min: 1.5, max: 4.0, unit: "mA" },
  tpdLH: { min: 40.0, max: 160.0, unit: "ns" },
  tpdHL: { min: 40.0, max: 160.0, unit: "ns" },
  "UVLO(+)": { min: 10.0, max: 14.0, unit: "V" },
  RP_ON: { min: 0.5, max: 2.0, unit: "ohm" },
  IL: { min: -2.0, max: 2.0, unit: "uA" },
};

export default function WaferView({ data }: { data: WaferMaps }) {
  const lotIds = useMemo(() => data.lots.map((l) => l.lot_id), [data]);
  const [lot, setLot] = useState(lotIds[0]);
  const [item, setItem] = useState(data.items[0]);

  const cells = data.maps[`${lot}|${item}`] ?? [];
  const spec = SPEC[item];
  const fails = cells.filter((c) => !c.pass_fail).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Wafer map</h1>
        <div className="flex flex-wrap gap-3">
          <Select label="Lot" value={lot} options={lotIds} onChange={setLot} />
          <Select label="Test item" value={item} options={data.items} onChange={setItem} />
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-sm">
        <Stat label="Die count" value={String(cells.length)} />
        <Stat label="Fails" value={String(fails)} warn={fails > 0} />
        <Stat label="Spec" value={spec ? `${spec.min} … ${spec.max} ${spec.unit}` : "—"} />
      </div>

      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
        <WaferMapChart
          cells={cells}
          item={item}
          unit={spec?.unit}
          specMin={spec?.min}
          specMax={spec?.max}
        />
      </div>
      <p className="text-xs text-[var(--muted)]">
        Heatmap colors the measured value across die coordinates (range = spec
        Min/Max). Red crosses mark failing die.
      </p>
    </div>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5">
      <span className="text-[var(--muted)]">{label}: </span>
      <span className={warn ? "font-semibold text-[#ef4444]" : "font-medium"}>{value}</span>
    </div>
  );
}
