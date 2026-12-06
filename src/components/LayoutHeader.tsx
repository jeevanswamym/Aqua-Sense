"use client";

import { Battery, Droplets, Play, Wifi } from "lucide-react";
import { cn } from "@/components/ui";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useAquaSense } from "@/components/AquaSenseProvider";

export function LayoutHeader() {
  const { mode, connected, latest, setMode } = useAquaSense();
  const live = mode === "live";
  const lastSynced = latest?.created_at
    ? new Date(latest.created_at).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
    : null;
  const batteryV = latest?.battery_v ?? null;
  const batteryPct = latest?.battery_pct ?? null;

  return (
    <header className="h-16 sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur-md supports-[backdrop-filter]:bg-slate-950/80">
      <div className="flex h-full items-center justify-between px-6 whitespace-nowrap">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-7 w-7 rounded-xl bg-gradient-to-br from-cyan-400 to-teal-500 flex items-center justify-center text-slate-950 shadow-lg">
            <Droplets className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-100 tracking-tight">AquaSense</div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">
              Autonomous Water Quality &amp; Spectroradiometric Platform
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={cn(
                "inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-medium uppercase tracking-tighter whitespace-nowrap",
                live && connected
                  ? "border-cyan-400/30 text-cyan-400 bg-cyan-400/10"
                  : live
                  ? "border-amber-500/30 text-amber-400 bg-amber-500/10"
                  : "border-slate-700 text-slate-500 bg-slate-900/50",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  live && connected ? "bg-cyan-400 animate-pulse" : live ? "bg-amber-500" : "bg-slate-500",
                )}
                aria-hidden="true"
              />
              {live ? (connected ? "LIVE" : "CONNECTING…") : "MOCK MODE"}
            </span>
            {lastSynced && (
              <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
                Last synced: {lastSynced}
              </span>
            )}
          </div>

          {/* Battery + Wi-Fi status pill */}
          <div className={cn(
            "flex items-center gap-2 rounded border px-3 py-1.5",
            "border-slate-700 bg-slate-900/50",
          )}>
            <Battery className="h-3 w-3 text-slate-400" aria-hidden="true" />
            <span className="text-[10px] font-mono text-slate-300 tabular-nums whitespace-nowrap">
              {batteryV != null ? batteryV.toFixed(2) : "—"} V
            </span>
            <span className="text-[10px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
              {batteryPct != null ? batteryPct.toFixed(0) : "—"}%
            </span>
            <Wifi className="h-3 w-3" aria-hidden="true" />
            <span className={cn(
              "text-[10px] font-medium uppercase tracking-tighter whitespace-nowrap",
              connected ? "text-cyan-400" : "text-slate-500",
            )}>
              {connected ? "ONLINE" : "OFFLINE"}
            </span>
          </div>

          <button
            onClick={() => setMode(live ? "mock" : "live")}
            className={cn(
              "inline-flex items-center gap-2 rounded border px-3 py-1.5 text-xs font-medium transition whitespace-nowrap",
              live
                ? "border-slate-700 text-slate-300 hover:bg-slate-900/50 dark:border-slate-700"
                : "border-cyan-400/30 text-cyan-400 bg-cyan-400/10 hover:bg-cyan-400/20",
            )}
          >
            <Play className="h-3 w-3" aria-hidden="true" />
            {live ? "Mock" : "Live"}
          </button>
          {!live && !isSupabaseConfigured && (
            <span className="text-[10px] text-rose-400 uppercase tracking-tighter whitespace-nowrap">
              Supabase not configured
            </span>
          )}
        </div>
      </div>
    </header>
  );
}