export type ParamStatus = "optimal" | "warning" | "critical" | "unknown";

export type ParticleType = "clean" | "algal_bloom" | "silt_sediment" | "high_minerals" | "unknown";

export type RelayState = "ON" | "OFF";
export type AppMode = "live" | "mock";
export type TimeRange = "1H" | "24H" | "7D" | "30D";

export interface TelemetryReading {
  id: string;
  device_id: string;
  created_at: string;
  chl_raw: number | null;
  chl_corrected: number | null;
  chl_percentage: number | null;
  turbidity_ntu: number | null;
  tds_ppm: number | null;
  temp_c: number | null;
  spectral_json: SpectralChannels | null;
  battery_v: number | null;
  battery_pct: number | null;
  particle_type: ParticleType;
}

export interface SpectralChannels {
  f1_415: number;
  f2_445: number;
  f3_480: number;
  f4_515: number;
  f5_555: number;
  f6_590: number;
  f7_630: number;
  f8_680: number;
  clear: number;
  nir: number;
}

export const SPECTRAL_CHANNELS: { key: keyof SpectralChannels; nm: number; label: string }[] = [
  { key: "f1_415", nm: 415, label: "415 nm Violet" },
  { key: "f2_445", nm: 445, label: "445 nm Indigo" },
  { key: "f3_480", nm: 480, label: "480 nm Blue" },
  { key: "f4_515", nm: 515, label: "515 nm Cyan" },
  { key: "f5_555", nm: 555, label: "555 nm Green" },
  { key: "f6_590", nm: 590, label: "590 nm Yellow" },
  { key: "f7_630", nm: 630, label: "630 nm Orange" },
  { key: "f8_680", nm: 680, label: "680 nm Red" },
];

export interface DeviceCommand {
  device_id: string;
  updated_at: string;
  sampling_interval_sec: number;
  trigger_sample: boolean;
  chl_k_factor: number;
  clean_water_baseline: number;
}

export interface ParticleClassification {
  type: ParticleType;
  label: string;
  variant: "ok" | "alert" | "warn";
  reasons: string[];
}

export interface ThresholdRule {
  param: string;
  unit: string;
  optimal: [number, number];
  warning: [number, number];
  formatter: (v: number) => string;
  precision: number;
}