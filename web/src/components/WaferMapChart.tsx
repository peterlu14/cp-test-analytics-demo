"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import type { WaferCell } from "@/lib/types";

const ReactECharts = dynamic(() => import("echarts-for-react"), { ssr: false });

interface Props {
  cells: WaferCell[];
  item: string;
  unit?: string | null;
  specMin?: number | null;
  specMax?: number | null;
}

// Blue -> Cyan -> Yellow -> Red, readable on the dark theme.
const COLORS = ["#4393c3", "#74add1", "#abd9e9", "#e0f3f8", "#fee090", "#fdae61", "#f46d43", "#d73027"];

export default function WaferMapChart({ cells, item, unit, specMin, specMax }: Props) {
  const option = useMemo(() => {
    const valid = cells.filter((d) => d.value != null && isFinite(d.value));
    if (!valid.length) return null;

    const values = valid.map((d) => d.value);
    const lo = specMin != null ? specMin : Math.min(...values);
    const hi = specMax != null ? specMax : Math.max(...values);

    const xCats = [...new Set(cells.map((d) => d.x))].sort((a, b) => a - b).map(String);
    const yCats = [...new Set(cells.map((d) => d.y))].sort((a, b) => a - b).map(String);

    const heatData = valid.map((d) => [String(d.x), String(d.y), d.value, d.dut_no]);
    const failData = cells
      .filter((d) => !d.pass_fail)
      .map((d) => [String(d.x), String(d.y), d.value, d.dut_no]);

    const fmtVal = (v: number | null) => (v != null ? `${v}${unit ? ` ${unit}` : ""}` : "no value");

    return {
      animation: false,
      backgroundColor: "transparent",
      grid: { top: 16, right: 120, bottom: 48, left: 48 },
      xAxis: {
        type: "category",
        data: xCats,
        name: "X",
        nameLocation: "middle",
        nameGap: 26,
        nameTextStyle: { color: "#93a0bd" },
        axisLabel: { fontSize: 10, color: "#93a0bd" },
        axisLine: { lineStyle: { color: "#273049" } },
      },
      yAxis: {
        type: "category",
        data: yCats,
        name: "Y",
        nameLocation: "middle",
        nameGap: 32,
        inverse: true,
        nameTextStyle: { color: "#93a0bd" },
        axisLabel: { fontSize: 10, color: "#93a0bd" },
        axisLine: { lineStyle: { color: "#273049" } },
      },
      visualMap: {
        seriesIndex: 0,
        dimension: 2,
        min: lo,
        max: hi,
        calculable: true,
        orient: "vertical",
        right: 8,
        top: 20,
        bottom: 40,
        inRange: { color: COLORS },
        formatter: (v: number) => v.toPrecision(4),
        textStyle: { color: "#93a0bd", fontSize: 11 },
      },
      tooltip: {
        backgroundColor: "#131927",
        borderColor: "#273049",
        textStyle: { color: "#e6ebf5" },
        formatter: (p: { data: [string, string, number | null, number | null]; seriesName: string }) => {
          const [x, y, val, dut] = p.data;
          const dutStr = dut != null ? `<br/>Die No: ${dut}` : "";
          const failTag =
            p.seriesName === "Fail"
              ? `<br/><span style="color:#ef4444;font-weight:bold">FAIL</span>`
              : "";
          return `X=${x}  Y=${y}${dutStr}<br/>${item}: ${fmtVal(val)}${failTag}`;
        },
      },
      series: [
        {
          type: "heatmap",
          data: heatData,
          progressive: 0,
          emphasis: { itemStyle: { shadowBlur: 6, shadowColor: "rgba(0,0,0,0.5)" } },
        },
        ...(failData.length
          ? [
              {
                name: "Fail",
                type: "scatter" as const,
                data: failData,
                symbol: "cross",
                symbolSize: 12,
                itemStyle: { color: "#ef4444" },
                z: 3,
              },
            ]
          : []),
      ],
    };
  }, [cells, item, unit, specMin, specMax]);

  if (!option)
    return <p className="py-8 text-center text-sm text-[var(--muted)]">No data</p>;

  return (
    <ReactECharts
      option={option}
      lazyUpdate
      style={{ height: 460, width: "100%" }}
      opts={{ renderer: "canvas" }}
    />
  );
}
