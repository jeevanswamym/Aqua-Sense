"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  type TooltipContentProps,
} from "recharts";
import { Palette, Droplet } from "lucide-react";
import { ParticleClassifier } from "./ParticleClassifier";
import type { SpectralChannels, TelemetryReading } from "@/types";

/** Rough RGB approximation from AS7341 channels, normalized to 0-255. */
function spectralToRgb(s: SpectralChannels): [number, number, number] {
  const r = s.f8_680 + 0.5 * s.f7_630;
  const g = s.f5_555 + 0.5 * s.f4_515;
  const b = s.f3_480 + 0.5 * s.f2_445 + 0.3 * s.f1_415;
  const max = Math.max(r, g, b, 1);
  const scale = 255 / max;
  return [Math.round(r * scale), Math.round(g * scale), Math.round(b * scale)];
}

interface SpectralVisualizerProps {
  reading: TelemetryReading | null;
}

export function SpectralVisualizer({ reading }: SpectralVisualizerProps) {
  const spectral = reading?.spectral_json;
  const hasData = Boolean(spectral);

  const data = [
    { nm: "415", value: spectral?.f1_415 ?? 0, color: "#8B5CF6" },
    { nm: "445", value: spectral?.f2_445 ?? 0, color: "#6366F1" },
    { nm: "480", value: spectral?.f3_480 ?? 0, color: "#3B82F6" },
    { nm: "515", value: spectral?.f4_515 ?? 0, color: "#06B6D4" },
    { nm: "555", value: spectral?.f5_555 ?? 0, color: "#22C55E" },
    { nm: "590", value: spectral?.f6_590 ?? 0, color: "#EAB308" },
    { nm: "630", value: spectral?.f7_630 ?? 0, color: "#F97316" },
    { nm: "680", value: spectral?.f8_680 ?? 0, color: "#DC2626" },
  ];

  const [r, g, b] = spectral ? spectralToRgb(spectral) : [200, 200, 200];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-sm flex flex-col h-full">
      <div className="flex items-center justify-between mb-4 min-w-0">
        <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2 truncate min-w-0">
          <Palette className="h-4 w-4 text-slate-400" aria-hidden="true" />
          AS7341 Spectral Response
        </h3>
        <span className="text-[10px] text-slate-500 uppercase tracking-tighter whitespace-nowrap shrink-0">
          {hasData ? "Live" : "No data"}
        </span>
      </div>

      <div className="h-64 w-full flex-1 min-h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 24, right: 30, left: 44, bottom: 14 }}
          >
            <CartesianGrid vertical stroke="#1e293b" strokeOpacity={0.6} />
            <XAxis type="number" dataKey="value" hide />
            <YAxis
              type="category"
              dataKey="nm"
              label={{ value: "Wavelength", position: "left", angle: 0, offset: 0 }}
              tick={{ fontSize: 11, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              content={({ active, payload }: TooltipContentProps) => {
                if (active && payload && payload.length) {
                  const entry = payload[0].payload as { nm: string; value: number };
                  return (
                    <div className="bg-slate-900 text-white px-3 py-2 rounded border border-slate-700 text-sm">
                      {entry.nm} nm: <b>{entry.value.toFixed(0)}</b>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Legend verticalAlign="top" align="right" height={36} />
            {data.map((entry) => (
              <Bar key={entry.nm} dataKey="value" fill={entry.color} radius={[4, 4, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-500 uppercase tracking-tighter">
        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: "#8B5CF6" }} aria-hidden="true" />
        <span>415 nm Violet</span>
        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: "#DC2626" }} aria-hidden="true" />
        <span>680 nm Red + NIR</span>
      </div>

      <div className="mt-6 flex items-center gap-4">
        <div className="flex-shrink-0">
          <div className="h-24 w-24 rounded-xl border border-slate-700 shadow-inner ring-1 ring-white/10 flex items-center justify-center" style={{ backgroundColor: `rgb(${r},${g},${b})` }}>
            <Droplet className="h-5 w-5 text-slate-900" aria-hidden="true" />
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
            RGB
          </div>
          <div className="text-lg font-mono font-bold text-slate-100 tabular-nums truncate whitespace-nowrap">
            {hasData ? `rgb(${r}, ${g}, ${b})` : "—"}
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            Approximated from spectral channels
          </div>
        </div>
      </div>

      <div className="mt-5">
        <ParticleClassifier reading={reading} />
      </div>
    </div>
  );
}