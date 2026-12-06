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
  chlRaw = 6.4;
  turbidity = 3.2;
  tds = 180;
  temp = 22;
  batteryV = 3.9;
  batteryPct = 98;

  next(): TelemetryReading {
    const now = new Date();

    // Turbidity: calm baseline with occasional runoff spikes
    if (Math.random() < 0.02) this.turbidity = 18 + Math.random() * 60; // spike
    else this.turbidity += (Math.random() * 2 - 1) * 0.5;
    this.turbidity = clamp(this.turbidity, 0.5, 90);

    // Chlorophyll raw correlates loosely with turbidity spikes (algal response)
    const bloomFactor = this.turbidity > 25 ? 1.4 : 1.0;
    this.chlRaw += (Math.random() * 2 - 1) * 0.25 * bloomFactor;
    this.chlRaw = clamp(this.chlRaw, 1, 45);

    // Turbidity-corrected chlorophyll: Chl_corr = Chl_raw / e^(-k * T)
    const k = 0.0085;
    const chlCorrected = this.chlRaw / Math.exp(-k * this.temp);

    // Chlorophyll percentage 0–100% relative to clean baseline (approx 50 µg/L max)
    const chlPct = clamp((chlCorrected / 50) * 100, 0, 100);

    // TDS temperature-compensated
    this.tds += (Math.random() * 2 - 1) * 2;
    this.tds = clamp(this.tds, 120, 900);

    // Temperature DS18B20
    this.temp += (Math.random() * 2 - 1) * 0.15;
    this.temp = clamp(this.temp, 16, 28);

    // Battery 3.7V Li-ion: slow drain with periodic solar top-up
    this.batteryV -= 0.0002;
    this.batteryPct -= 0.004;
    if (Math.random() < 0.15) {
      this.batteryV = clamp(this.batteryV + 0.02, 3.3, 4.2);
      this.batteryPct = clamp(this.batteryPct + 0.5, 0, 100);
    }
    this.batteryV = clamp(this.batteryV, 3.0, 4.2);
    this.batteryPct = clamp(this.batteryPct, 12, 100);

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

    // Particle classification hint
    let particleType: TelemetryReading["particle_type"] = "clean";
    if (chlPct > 60 && this.turbidity > 25) particleType = "algal_bloom";
    else if (this.turbidity > 25 && chlPct < 25) particleType = "silt_sediment";
    else if (this.turbidity <= 25 && this.tds > 600) particleType = "high_minerals";

    return {
      id: `mock-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      device_id: DEVICE_ID,
      created_at: now.toISOString(),
      chl_raw: parseFloat(this.chlRaw.toFixed(2)),
      chl_corrected: parseFloat(chlCorrected.toFixed(2)),
      chl_percentage: parseFloat(chlPct.toFixed(1)),
      turbidity_ntu: parseFloat(this.turbidity.toFixed(2)),
      tds_ppm: Math.round(this.tds),
      temp_c: parseFloat(this.temp.toFixed(2)),
      spectral_json: spectral,
      battery_v: parseFloat(this.batteryV.toFixed(2)),
      battery_pct: parseFloat(this.batteryPct.toFixed(1)),
      particle_type: particleType,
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
    trigger_sample: false,
    chl_k_factor: 0.0085,
    clean_water_baseline: 1.0,
  };
}