"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Download } from "lucide-react";
import type { TooltipContentProps } from "recharts";
import { cn } from "@/components/ui";
import { PARAM_THRESHOLDS } from "@/lib/thresholds";
import type { TelemetryReading, TimeRange } from "@/types";
import { useAquaSense } from "@/components/AquaSenseProvider";
import React from "react";

const RANGE_LABELS: Record<TimeRange, string> = {
  "1H": "Last Hour",
  "24H": "Last 24 Hours",
  "7D": "Last 7 Days",
  "30D": "Last 30 Days",
};

const SERIES = [
  { key: "ph", label: "pH", color: "#ef4444", yAxisId: "left" },
  { key: "dissolved_oxygen", label: "Dissolved O₂", color: "#22c55e", yAxisId: "left" },
  { key: "temp_c", label: "Temp", color: "#f97316", yAxisId: "left" },
  { key: "turbidity_ntu", label: "Turbidity", color: "#3b82f6", yAxisId: "right" },
  { key: "tds", label: "TDS", color: "#8b5cf6", yAxisId: "right" },
  { key: "chl_corrected", label: "Chl‑a (corr.)", color: "#eab308", yAxisId: "right" },
];

export function HistoricalTrends() {
  const { filteredReadings, range, setRange, exportCsv, latest } = useAquaSense();
  const [activeKeys, setActiveKeys] = useSetState(new Set(SERIES.map((s) => s.key)));

  const toggleKey = (key: string) => {
    setActiveKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (filteredReadings.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-8 shadow-sm flex flex-col items-center justify-center h-80">
        <h3 className="text-sm font-semibold text-slate-100 mb-2">Historical Trends</h3>
        <p className="text-[10px] text-slate-500">No telemetry data available yet.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 shadow-sm flex flex-col h-full">
      <div className="border-b border-slate-800/60 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-100">Historical Trends</h3>
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-tighter">{RANGE_LABELS[range]}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex flex-wrap gap-1" aria-label="Series">
            {SERIES.map((s) => (
              <button
                key={s.key}
                onClick={() => toggleKey(s.key)}
                className={cn(
                  "flex items-center gap-1 px-2.5 py-1 rounded border text-[10px] font-medium transition whitespace-nowrap",
                  activeKeys.has(s.key)
                    ? `border-${colorName(s.color)} bg-${colorName(s.color)}/10 text-${colorName(s.color)}-400 dark:bg-${colorName(s.color)}/20`
                    : "border-slate-700 bg-slate-900 text-slate-400 hover:bg-slate-800",
                )}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: s.color }}
                  aria-hidden="true"
                />
                {s.label}
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            <RangeToggle range={range} setRange={setRange} />
            <button
              onClick={exportCsv}
              className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-[10px] font-medium text-slate-300 hover:bg-slate-800 transition shadow-sm"
              title="Export CSV"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">Export CSV</span>
              CSV
            </button>
          </div>
        </div>
      </div>

      <div className="h-64 w-full px-5 pb-4 flex-1 min-h-[200px]">
        <Chart data={filteredReadings} activeKeys={activeKeys} />
      </div>

      <div className="border-t border-slate-800/60 px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 uppercase tracking-tighter">
        <span className="tabular-nums">
          Latest: {latest?.created_at ? new Date(latest.created_at).toLocaleString() : "—"}
        </span>
        <span className="tabular-nums">
          {filteredReadings.length} points
        </span>
      </div>
    </div>
  );
}

function Chart({ data, activeKeys }: { data: TelemetryReading[]; activeKeys: Set<string> }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={data}
        margin={{ top: 18, right: 24, left: 8, bottom: 10 }}
        barCategoryGap={10}
        syncId="aqua-chart"
      >
        <CartesianGrid stroke="#1e293b" vertical={false} strokeOpacity={0.6} />
        <XAxis
          dataKey="created_at"
          tick={{ fontSize: 10, fill: "#64748b" }}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
          tickFormatter={(v: string) => new Date(v).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        />
        <YAxis
          yAxisId="left"
          type="number"
          width={40}
          tick={{ fontSize: 10, fill: "#64748b" }}
          axisLine={false}
          tickLine={false}
          label={{ value: "pH / DO / Temp", angle: -90, position: "insideLeft", offset: -4 }}
        />
        <YAxis
          yAxisId="right"
          type="number"
          width={40}
          orientation="right"
          tick={{ fontSize: 10, fill: "#64748b" }}
          axisLine={false}
          tickLine={false}
          label={{ value: "Turbidity / TDS / Chl‑a", angle: -90, position: "insideRight", offset: 4 }}
        />
        <Tooltip cursor={{ strokeDasharray: "3 3" }} content={TrendTooltip} />
        {SERIES.filter((s) => activeKeys.has(s.key)).map((s) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            stroke={s.color}
            strokeWidth={2}
            dot={false}
            yAxisId={s.yAxisId}
            hide={!activeKeys.has(s.key)}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

function TrendTooltip({ active, payload }: TooltipContentProps) {
  if (!active || payload.length === 0) return null;
  const entry = payload[0].payload as TelemetryReading;
  const fmt = (key: string) => {
    const rule = PARAM_THRESHOLDS[key as keyof typeof PARAM_THRESHOLDS];
    const v = entry[key as keyof TelemetryReading];
    if (v === null || v === undefined) return "—";
    return rule ? `${rule.formatter(v as number)}${rule.unit}` : String(v);
  };
  return (
    <div className="bg-slate-900 border border-slate-700 p-2 rounded shadow-lg text-[10px]">
      <div className="font-mono text-slate-300 mb-1 tabular-nums">{new Date(entry.created_at).toLocaleString()}</div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        {SERIES.filter((s) => entry[s.key as keyof TelemetryReading] != null).map((s) => (
          <div key={s.key} className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} aria-hidden="true" />
            <span className="text-slate-400">{s.label}</span>
            <span className="font-mono font-semibold text-slate-100 tabular-nums">{fmt(s.key)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function RangeToggle({ range, setRange }: { range: TimeRange; setRange: (r: TimeRange) => void }) {
  const ranges: TimeRange[] = ["1H", "24H", "7D", "30D"];
  return (
    <div className="inline-flex rounded border border-slate-700 bg-slate-900 shadow-sm">
      {ranges.map((r) => (
        <button
          key={r}
          onClick={() => setRange(r)}
          className={cn(
            "px-2.5 py-1 text-[10px] font-medium transition whitespace-nowrap",
            r === range
              ? "border-cyan-400/30 text-cyan-400 bg-cyan-400/10"
              : "text-slate-500 hover:text-slate-300 dark:hover:bg-slate-800",
          )}
        >
          {r}
        </button>
      ))}
    </div>
  );
}

function useSetState<T>(initial: T) {
  const [value, setValue] = React.useState<T>(initial);
  return [value, (updater: (v: T) => T) => setValue(updater)] as const;
}

const COLOR_NAMES: Record<string, string> = {
  "#ef4444": "rose",
  "#22c55e": "emerald",
  "#f97316": "amber",
  "#3b82f6": "blue",
  "#8b5cf6": "violet",
  "#eab308": "yellow",
};

function colorName(c: string): string {
  return COLOR_NAMES[c] ?? "zinc";
}