"use client";

import { MapPin, Link } from "lucide-react";
import { cn } from "@/components/ui";
import { useAquaSense } from "@/components/AquaSenseProvider";

/** Home geofence (harbor / deployment site). Adjust to your deployment. */
const GEOFENCE = { lat: 37.7749, lng: -122.4194, radiusM: 100 };

function haversineM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6_371_000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function GpsMapCard() {
  const { latest } = useAquaSense();
  const lat = latest?.lat ?? null;
  const lng = latest?.lng ?? null;
  const inside =
    lat != null && lng != null
      ? haversineM(lat, lng, GEOFENCE.lat, GEOFENCE.lng) <= GEOFENCE.radiusM
      : null;

  const mapUrl = lat != null && lng != null
    ? `https://www.openstreetmap.org/#map=16/${lat}/${lng}`
    : null;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-sm flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
          <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
          GPS Location
        </h3>
        <span className={cn("text-[10px] font-bold rounded-full px-2.5 py-0.5 border uppercase tracking-tighter", inside === true ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10" : inside === false ? "border-rose-500/30 text-rose-400 bg-rose-500/10" : "border-slate-700 text-slate-500 bg-slate-900/50")}>
          {inside === true ? "Inside Geofence" : inside === false ? "Outside Geofence" : "—"}
        </span>
      </div>

      <div className="space-y-3 flex-1 min-h-0">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-slate-500 w-16 tabular-nums">Latitude</span>
          <span className="text-sm font-semibold text-slate-100 tabular-nums">
            {lat != null ? lat.toFixed(6) : "—"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-slate-500 w-16 tabular-nums">Longitude</span>
          <span className="text-sm font-semibold text-slate-100 tabular-nums">
            {lng != null ? lng.toFixed(6) : "—"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-slate-500 w-16 tabular-nums">Geofence</span>
          <span className="text-sm text-slate-500 tabular-nums">
            {GEOFENCE.radiusM} m radius @ {GEOFENCE.lat.toFixed(4)}, {GEOFENCE.lng.toFixed(4)}
          </span>
        </div>
      </div>

      {mapUrl ? (
        <div className="mt-5">
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 w-full rounded border border-slate-700 bg-slate-900/50 px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 transition shadow-sm"
          >
            <Link className="h-4 w-4 text-slate-400" aria-hidden="true" />
            View on OpenStreetMap
          </a>
        </div>
      ) : (
        <p className="mt-5 text-[10px] text-slate-500 uppercase tracking-tighter">Waiting for GPS fix…</p>
      )}
    </div>
  );
}