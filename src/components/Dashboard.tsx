"use client";

import { LayoutHeader } from "@/components/LayoutHeader";
import { TelemetryGrid } from "@/components/TelemetryGrid";
import { SpectralVisualizer } from "@/components/SpectralVisualizer";
import { HistoricalTrends } from "@/components/HistoricalTrends";
import { DeviceControlPanel } from "@/components/DeviceControlPanel";
import { GpsMapCard } from "@/components/GpsMapCard";
import { useAquaSense } from "@/components/AquaSenseProvider";

export function Dashboard() {
  const { latest } = useAquaSense();

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100">
      <LayoutHeader />

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* KPI Metric Cards Grid (full width, 6 across on xl) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <TelemetryGrid reading={latest} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Historical Time-Series Chart — 8 of 12 columns */}
            <div className="lg:col-span-8">
              <HistoricalTrends />
            </div>

            {/* AS7341 Spectral + RGB Visualizer — 4 of 12 columns */}
            <div className="lg:col-span-4">
              <SpectralVisualizer reading={latest} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Device Control Panel — 7 of 12 columns */}
            <div className="lg:col-span-7">
              <DeviceControlPanel />
            </div>

            {/* GPS & Pod Status — 5 of 12 columns */}
            <div className="lg:col-span-5">
              <GpsMapCard />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}