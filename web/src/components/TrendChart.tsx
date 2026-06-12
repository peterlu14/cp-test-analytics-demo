"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import type { TrendPoint } from "@/lib/types";

const ReactECharts = dynamic(() => import("echarts-for-react"), { ssr: false });

interface Props {
  rows: TrendPoint[];
  item: string;
  unit?: string | null;
  specMin?: number | null;
  specMax?: number | null;
}

// Statistical process control bands derived from the per-lot subgroup stats.
// Adapted from the real platform's TrendChart: grand mean weighted by n,
// between-lot sigma drives UCL/LCL, within-lot sigma drives Cp/Cpk.
export function calcSpc(rows: TrendPoint[], specMin?: number | null, specMax?: number | null) {
  if (!rows.length) return null;
  const means = rows.map((r) => r.mean);
  const stds = rows.map((r) => r.std ?? 0);

  const totalN = rows.reduce((s, r) => s + r.n, 0);
  const grandMean = rows.reduce((s, r) => s + r.mean * r.n, 0) / totalN;

  const varBetween = means.reduce((s, m) => s + (m - grandMean) ** 2, 0) / means.length;
  const sigmaBetween = Math.sqrt(varBetween);
  const ucl = grandMean + 3 * sigmaBetween;
  const lcl = grandMean - 3 * sigmaBetween;

  const sigmaWithin = stds.reduce((s, v) => s + v, 0) / stds.length;
  let cp: number | null = null;
  let cpk: number | null = null;
  if (sigmaWithin > 0 && specMin != null && specMax != null) {
    cp = (specMax - specMin) / (6 * sigmaWithin);
    cpk = Math.min(
      (specMax - grandMean) / (3 * sigmaWithin),
      (grandMean - specMin) / (3 * sigmaWithin)
    );
  }
  return { grandMean, sigmaBetween, ucl, lcl, cp, cpk };
}

export default function TrendChart({ rows, item, unit, specMin, specMax }: Props) {
  const spc = useMemo(() => calcSpc(rows, specMin, specMax), [rows, specMin, specMax]);

  const option = useMemo(() => {
    const labels = rows.map((r) => `${r.lot_id} ${r.wafer_id}`);
    const means = rows.map((r) => r.mean);
    const stds = rows.map((r) => r.std ?? 0);
    const p5s = rows.map((r) => r.p5);
    const p95s = rows.map((r) => r.p95);
    const upper = means.map((m, i) => +(m + stds[i]).toFixed(6));
    const lower = means.map((m, i) => +(m - stds[i]).toFixed(6));
    const diffBand = upper.map((u, i) => +(u - lower[i]).toFixed(6));

    const xEnd = labels.length - 1;

    return {
      animation: false,
      backgroundColor: "transparent",
      textStyle: { color: "#93a0bd", fontSize: 12 },
      grid: { top: 28, right: 90, bottom: 96, left: 64 },
      xAxis: {
        type: "category",
        data: labels,
        axisLabel: { rotate: -40, fontSize: 10, color: "#93a0bd" },
        axisLine: { lineStyle: { color: "#273049" } },
      },
      yAxis: {
        type: "value",
        scale: true,
        name: unit || item,
        nameLocation: "middle",
        nameGap: 48,
        nameTextStyle: { color: "#93a0bd" },
        axisLabel: { color: "#93a0bd" },
        splitLine: { lineStyle: { color: "#1b2336" } },
      },
      legend: {
        bottom: 4,
        data: ["±1σ", "P5", "P95", "Mean", "UCL/LCL"],
        textStyle: { color: "#93a0bd" },
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: "#131927",
        borderColor: "#273049",
        textStyle: { color: "#e6ebf5" },
        formatter: (params: unknown[]) => {
          const ps = params as { dataIndex: number }[];
          const idx = ps[0]?.dataIndex ?? 0;
          const r = rows[idx];
          const time = r?.test_time
            ? new Date(r.test_time).toLocaleString("en-CA", {
                dateStyle: "short",
                timeStyle: "short",
              })
            : "";
          return [
            `<b>${labels[idx]}</b>`,
            time ? `time: ${time}` : "",
            `Mean: ${means[idx].toPrecision(5)}`,
            `σ: ${stds[idx].toPrecision(4)}`,
            `P5: ${p5s[idx]}  P95: ${p95s[idx]}`,
            `n=${r.n}`,
          ]
            .filter(Boolean)
            .join("<br/>");
        },
      },
      series: [
        {
          name: "lower",
          type: "line",
          data: lower,
          stack: "band",
          symbol: "none",
          lineStyle: { opacity: 0 },
          areaStyle: { opacity: 0 },
          silent: true,
        },
        {
          name: "±1σ",
          type: "line",
          data: diffBand,
          stack: "band",
          symbol: "none",
          lineStyle: { opacity: 0 },
          areaStyle: { color: "#5b9dff", opacity: 0.15 },
          tooltip: { show: false },
        },
        {
          name: "P5",
          type: "scatter",
          data: p5s,
          symbol: "rect",
          symbolSize: [12, 2],
          itemStyle: { color: "#93a0bd" },
          tooltip: { show: false },
        },
        {
          name: "P95",
          type: "scatter",
          data: p95s,
          symbol: "rect",
          symbolSize: [12, 2],
          itemStyle: { color: "#93a0bd" },
          tooltip: { show: false },
        },
        {
          name: "Mean",
          type: "line",
          data: means.map((m) => ({
            value: m,
            itemStyle:
              spc && (m > spc.ucl || m < spc.lcl)
                ? { color: "#ef4444", borderColor: "#ef4444" }
                : { color: "#5b9dff" },
          })),
          symbol: "circle",
          symbolSize: 7,
          lineStyle: { width: 2, color: "#5b9dff" },
        },
        ...(spc
          ? [
              {
                name: "UCL/LCL",
                type: "line" as const,
                data: Array(labels.length).fill(+spc.ucl.toFixed(6)),
                symbol: "none",
                lineStyle: { type: "dotted" as const, width: 1.5, color: "#f97316" },
                endLabel: { show: true, formatter: `UCL=${spc.ucl.toPrecision(4)}`, fontSize: 10, color: "#f97316" },
                tooltip: { show: false },
                silent: true,
              },
              {
                name: "LCL",
                type: "line" as const,
                data: Array(labels.length).fill(+spc.lcl.toFixed(6)),
                symbol: "none",
                lineStyle: { type: "dotted" as const, width: 1.5, color: "#f97316" },
                endLabel: { show: true, formatter: `LCL=${spc.lcl.toPrecision(4)}`, fontSize: 10, color: "#f97316" },
                tooltip: { show: false },
                silent: true,
              },
            ]
          : []),
        ...(specMin != null
          ? [
              {
                type: "line" as const,
                data: [[0, specMin], [xEnd, specMin]],
                symbol: "none",
                lineStyle: { type: "dashed" as const, width: 1.5, color: "#ef4444" },
                endLabel: { show: true, formatter: `Min=${specMin}`, fontSize: 11, color: "#ef4444" },
                tooltip: { show: false },
                silent: true,
              },
            ]
          : []),
        ...(specMax != null
          ? [
              {
                type: "line" as const,
                data: [[0, specMax], [xEnd, specMax]],
                symbol: "none",
                lineStyle: { type: "dashed" as const, width: 1.5, color: "#ef4444" },
                endLabel: { show: true, formatter: `Max=${specMax}`, fontSize: 11, color: "#ef4444" },
                tooltip: { show: false },
                silent: true,
              },
            ]
          : []),
      ],
    };
  }, [rows, item, unit, specMin, specMax, spc]);

  return (
    <ReactECharts
      option={option}
      style={{ height: 340, width: "100%" }}
      opts={{ renderer: "canvas" }}
    />
  );
}
