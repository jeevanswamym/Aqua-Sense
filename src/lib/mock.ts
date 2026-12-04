import type {
  DeviceCommand,
  SpectralChannels,
  TelemetryReading,
  TimeRange,
} from "@/types";
import { SPECTRAL_CHANNELS } from "@/types";

export const DEVICE_ID = process.env.NEXT_PUBLIC_AQUASENSE_DEVICE_ID ?? "ESP32-AQUASENSE-01";

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

const spectralBase: SpectralChannels = {
  f1_415: 420,
  f2_445: 610,
  f3_480: 950,
  f4_515: 1400,
  f5_555: 2100,
  f6_590: 1600,
  f7_630: 900,
  f8_680: 520,
  clear: 8500,
  nir: 700,
};

/** Mutable simulation state so readings drift realistically over time. */
export class MockSim {
  ph = 7.2;
  turbidity = 3.2;
  chlRaw = 6.4;
  do = 7.9;
  tds = 180;
  temp = 22;
  battery = 98;
  lat = 37.7749;
  lng = -122.4194;
  solar = 65;

  next(): TelemetryReading {
    const now = new Date();

    // Slow random walk for baseline parameters
    this.ph += (Math.random() * 2 - 1) * 0.04;
    this.ph = clamp(this.ph, 6.5, 8.0);

    // Turbidity: calm baseline with occasional runoff spikes
    if (Math.random() < 0.02) this.turbidity = 18 + Math.random() * 60; // spike
    else this.turbidity += (Math.random() * 2 - 1) * 0.5;
    this.turbidity = clamp(this.turbidity, 0.5, 90);

    // Chlorophyll correlates loosely with turbidity spikes (algal response)
    const bloomFactor = this.turbidity > 25 ? 1.4 : 1.0;
    this.chlRaw += (Math.random() * 2 - 1) * 0.25 * bloomFactor;
    this.chlRaw = clamp(this.chlRaw, 1, 45);

    // Dissolved oxygen inversely tracks temperature, small noise
    this.do += (Math.random() * 2 - 1) * 0.08;
    this.do = clamp(this.do, 4.5, 9.5);

    this.tds += (Math.random() * 2 - 1) * 2;
    this.tds = clamp(this.tds, 120, 320);

    this.temp += (Math.random() * 2 - 1) * 0.15;
    this.temp = clamp(this.temp, 16, 28);

    // GPS jitter (~3 m noise around home)
    this.lat += (Math.random() * 2 - 1) * 0.00003;
    this.lng += (Math.random() * 2 - 1) * 0.00003;

    // Battery: slow drain with periodic solar top-up
    this.battery -= 0.004;
    this.solar += (Math.random() * 2 - 1) * 3;
    this.solar = clamp(this.solar, 0, 100);
    if (this.solar > 70 && Math.random() < 0.15) this.battery = clamp(this.battery + 0.05, 0, 100);
    this.battery = clamp(this.battery, 12, 100);

    // Spectral: green/red rise during bloom-like conditions
    const algal = this.chlRaw > 20 ? 1.5 : 1.0;
    const spectral: SpectralChannels = { ...spectralBase };
    for (const ch of SPECTRAL_CHANNELS) {
      let v = spectralBase[ch.key] * (1 + (Math.random() * 2 - 1) * 0.12);
      if (ch.key === "f5_555" || ch.key === "f7_630" || ch.key === "f8_680") v *= algal;
      spectral[ch.key] = Math.max(0, v);
    }
    spectral.clear = 7500 + Math.random() * 2000;
    spectral.nir = 600 + Math.random() * 400;

    return {
      id: `mock-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      device_id: DEVICE_ID,
      created_at: now.toISOString(),
      ph: parseFloat(this.ph.toFixed(2)),
      turbidity_ntu: parseFloat(this.turbidity.toFixed(2)),
      chl_raw: parseFloat(this.chlRaw.toFixed(2)),
      chl_corrected: parseFloat((this.chlRaw * 0.92).toFixed(2)), // k-factor ~0.92 mock
      dissolved_oxygen: parseFloat(this.do.toFixed(2)),
      tds: Math.round(this.tds),
      temp_c: parseFloat(this.temp.toFixed(2)),
      spectral_json: spectral,
      lat: parseFloat(this.lat.toFixed(6)),
      lng: parseFloat(this.lng.toFixed(6)),
      battery_pct: parseFloat(this.battery.toFixed(1)),
    };
  }
}

/** Generate a backfilled history window for the selected time range (mock mode). */
export function generateMockHistory(range: TimeRange, sim: MockSim): TelemetryReading[] {
  const now = Date.now();
  const spanMs = {
    "1H": 60 * 60 * 1000,
    "24H": 24 * 60 * 60 * 1000,
    "7D": 7 * 24 * 60 * 60 * 1000,
    "30D": 30 * 24 * 60 * 60 * 1000,
  }[range];

  // Point density per range so charts stay performant
  const pointCount = { "1H": 60, "24H": 144, "7D": 168, "30D": 720 }[range];
  const stepMs = spanMs / (pointCount - 1);

  const readings: TelemetryReading[] = [];
  const saved = { ...sim }; // snapshot, restore after backfill

  for (let i = 0; i < pointCount; i++) {
    const ts = new Date(now - spanMs + i * stepMs);
    // Advance simulation deterministically-ish by calling next() then overriding timestamp
    const r = sim.next();
    readings.push({ ...r, created_at: ts.toISOString() });
  }

  Object.assign(sim, saved); // restore live simulation state
  return readings.reverse();
}

export interface MockCommandState extends Partial<DeviceCommand> {
  device_id: string;
}

export function defaultCommands(): DeviceCommand {
  return {
    device_id: DEVICE_ID,
    updated_at: new Date().toISOString(),
    sampling_interval_sec: 300,
    nav_mode: "Station-Keeping",
    relay_state: "OFF",
    trigger_sample: false,
    chl_k_factor: 1.0,
    ph_offset: 0.0,
  };
}