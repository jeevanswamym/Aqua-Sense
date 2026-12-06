"use client";

import { LayoutHeader } from "@/components/LayoutHeader";
import { TelemetryGrid } from "@/components/TelemetryGrid";
import { SpectralVisualizer } from "@/components/SpectralVisualizer";
import { HistoricalTrends } from "@/components/HistoricalTrends";
import { DeviceControlPanel } from "@/components/DeviceControlPanel";
import { useAquaSense } from "@/components/AquaSenseProvider";

export function Dashboard() {
  const { latest } = useAquaSense();

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100">
      <LayoutHeader />

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Top KPI Row — 4 equal-height cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <TelemetryGrid reading={latest} />
          </div>

          {/* Middle Analytics Row — Chart (8/12) + Spectral + Classifier (4/12) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <HistoricalTrends />
            </div>
            <div className="lg:col-span-4">
              <SpectralVisualizer reading={latest} />
            </div>
          </div>

          {/* Bottom Control Panel — Full width */}
          <div>
            <DeviceControlPanel />
          </div>
        </div>
      </main>
    </div>
  );
}