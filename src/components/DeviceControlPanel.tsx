"use client";

import React from "react";
import { Battery, Play, RefreshCw } from "lucide-react";
import { cn } from "@/components/ui";
import { useAquaSense } from "@/components/AquaSenseProvider";

const INTERVAL_OPTS = [
  { sec: 60, label: "1 min" },
  { sec: 300, label: "5 min" },
  { sec: 600, label: "10 min" },
  { sec: 900, label: "15 min" },
  { sec: 1800, label: "30 min" },
  { sec: 3600, label: "60 min" },
];

export function DeviceControlPanel() {
  const { commands, sendCommand, triggerSample, mode } = useAquaSense();
  const cmd = commands;
  const local = React.useMemo<{
    sampling_interval_sec: number;
    chl_k_factor: number;
    clean_water_baseline: number;
  }>(
    () => ({
      sampling_interval_sec: cmd?.sampling_interval_sec ?? 300,
      chl_k_factor: cmd?.chl_k_factor ?? 0.0085,
      clean_water_baseline: cmd?.clean_water_baseline ?? 1.0,
    }),
    [cmd],
  );

  const debounceRef = React.useRef<number | null>(null);
  const sendDebounced = (patch: Partial<typeof local>) => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => sendCommand(patch), 400);
  };

  const minText = (sec: number) => {
    const opt = INTERVAL_OPTS.find((o) => o.sec === sec);
    return opt ? opt.label : `${sec / 60} min`;
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-sm flex flex-col h-full">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
          <Battery className="h-4 w-4 text-slate-400" aria-hidden="true" />
          ESP32 Control Panel
        </h3>
        <span className={cn("text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-tighter", mode === "live" ? "text-cyan-400 border-cyan-400/30 bg-cyan-400/10" : "text-slate-500 border-slate-700 bg-slate-900/50")}>
          {mode === "live" ? "Live Control" : "Mock Mode"}
        </span>
      </div>

      <ControlSection title="Sampling Interval" hint="How often the pod samples & uploads">
        <div className="flex items-baseline gap-2 mb-3">
          <span className="text-lg font-mono font-bold text-slate-100 tabular-nums">
            {minText(local.sampling_interval_sec)}
          </span>
          <span className="text-[10px] text-slate-500 tabular-nums">({local.sampling_interval_sec} s)</span>
        </div>
        <input
          type="range"
          min="60"
          max="3600"
          step="60"
          value={local.sampling_interval_sec}
          onChange={(e) => {
            const v = Number(e.target.value);
            sendDebounced({ sampling_interval_sec: v });
          }}
          className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
        />
        <div className="flex justify-between text-[10px] text-slate-500 mt-1">
          {INTERVAL_OPTS.map((o) => (
            <span key={o.sec}>{o.label}</span>
          ))}
        </div>
      </ControlSection>

      <ControlSection title="Trigger Instant Sample" hint="Force an immediate lab-grade reading">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={triggerSample}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 rounded border border-slate-700 bg-slate-900/50 py-2.5 text-[10px] font-semibold text-slate-300 transition shadow-sm",
              "hover:bg-slate-800 hover:border-slate-600",
            )}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Trigger Now
          </button>
        </div>
        <p className="mt-2 text-[10px] text-cyan-400">
          Sets trigger_sample — ESP32 executes and auto-resets the flag.
        </p>
      </ControlSection>

      <ControlSection title="Turbidity Compensation k‑Factor" hint="Chl_corr = Chl_raw / e^(−k·T)">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] text-slate-500">k‑Factor</label>
          <div className="relative">
            <input
              type="number"
              min="0.0001"
              max="0.1"
              step="0.0001"
              value={local.chl_k_factor}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isFinite(v)) return;
                sendDebounced({ chl_k_factor: v });
              }}
              className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[10px] text-slate-300 focus:ring-1 focus:ring-cyan-400 outline-none tabular-nums"
            />
            <span className="absolute right-3 top-2.5 text-[10px] text-slate-500">×</span>
          </div>
        </div>
      </ControlSection>

      <ControlSection title="Clean‑Water Baseline Calibration" hint="Reference chlorophyll for 0% index">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1">
            <label className="text-[10px] text-slate-500 block mb-1">Baseline (µg/L)</label>
            <input
              type="number"
              min="1"
              max="200"
              step="1"
              value={local.clean_water_baseline}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isFinite(v)) return;
                sendDebounced({ clean_water_baseline: v });
              }}
              className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[10px] text-slate-300 focus:ring-1 focus:ring-cyan-400 outline-none tabular-nums"
            />
          </div>
          <button
            onClick={() => sendCommand({ clean_water_baseline: local.clean_water_baseline })}
            className="rounded border border-slate-700 bg-slate-900/50 px-3 py-1.5 text-[10px] font-medium text-slate-300 hover:bg-slate-800 transition shadow-sm whitespace-nowrap"
          >
            <RefreshCw className="h-3 w-3 mr-1.5" aria-hidden="true" />
            Calibrate
          </button>
        </div>
      </ControlSection>

      <div className="mt-auto pt-4 flex items-center gap-2 text-[10px] text-slate-500 uppercase tracking-tighter">
        <span className="font-mono text-slate-300 tabular-nums">{cmd?.updated_at ? new Date(cmd.updated_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}</span>
      </div>
    </div>
  );
}

function ControlSection({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="mb-4 last:mb-0 border-b border-slate-800/60 pb-3">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1">
          <h4 className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{title}</h4>
          <span className="text-[10px] text-slate-600">· {hint}</span>
        </div>
      </div>
      {children}
    </div>
  );
}