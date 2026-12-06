"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  DeviceCommand,
  TelemetryReading,
  TimeRange,
} from "@/types";
import { DEVICE_ID, defaultCommands, generateMockHistory, MockSim } from "@/lib/mock";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import type { RealtimeChannel } from "@supabase/supabase-js";

interface AquaSenseContextValue {
  mode: "live" | "mock";
  setMode: (m: "live" | "mock") => void;
  readings: TelemetryReading[];
  latest: TelemetryReading | null;
  commands: DeviceCommand | null;
  range: TimeRange;
  setRange: (r: TimeRange) => void;
  filteredReadings: TelemetryReading[];
  connected: boolean;
  sendCommand: (patch: Partial<DeviceCommand>) => Promise<void>;
  triggerSample: () => Promise<void>;
  exportCsv: () => void;
}

const CTX = createContext<AquaSenseContextValue | null>(null);

export function useAquaSense() {
  const c = useContext(CTX);
  if (!c) throw new Error("useAquaSense must be used within AquaSenseProvider");
  return c;
}

const RANGE_SPAN_MS: Record<TimeRange, number> = {
  "1H": 60 * 60 * 1000,
  "24H": 24 * 60 * 60 * 1000,
  "7D": 7 * 24 * 60 * 60 * 1000,
  "30D": 30 * 24 * 60 * 60 * 1000,
};

export function AquaSenseProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<"live" | "mock">(() =>
    isSupabaseConfigured ? "live" : "mock"
  );
  const [readings, setReadings] = useState<TelemetryReading[]>([]);
  const [latest, setLatest] = useState<TelemetryReading | null>(null);
  const [commands, setCommands] = useState<DeviceCommand | null>(null);
  const [range, setRange] = useState<TimeRange>("24H");
  const [connected, setConnected] = useState(false);

  const simRef = useRef(new MockSim());
  const channelsRef = useRef<Record<string, RealtimeChannel | null>>({
    telemetry: null,
    commands: null,
  });
  const tickerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchInitial = useCallback(async () => {
    if (!supabase) return;
    try {
      const [logRes, cmdRes] = await Promise.all([
        supabase
          .from("telemetry_logs")
          .select("*")
          .eq("device_id", DEVICE_ID)
          .order("created_at", { ascending: false })
          .limit(300),
        supabase
          .from("device_commands")
          .select("*")
          .eq("device_id", DEVICE_ID)
          .maybeSingle(),
      ]);
      if (logRes.data) {
        const ordered = [...logRes.data].reverse() as TelemetryReading[];
        setReadings(ordered);
        setLatest(ordered[ordered.length - 1] ?? null);
      }
      if (cmdRes.data) setCommands(cmdRes.data as DeviceCommand);
      setConnected(true);
    } catch (err) {
      console.error("[AquaSense] initial fetch failed:", err);
      setConnected(false);
    }
  }, []);

  const subscribe = useCallback(() => {
    if (!supabase) return;

    const telemetry = supabase
      .channel("aqua-telemetry")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "telemetry_logs",
          filter: `device_id=eq.${DEVICE_ID}`,
        },
        (payload: unknown) => {
          const r = (payload as { new: TelemetryReading }).new as TelemetryReading;
          setReadings((old) => [r, ...old].slice(0, 500));
          setLatest(r);
        },
      )
      .subscribe((status: unknown) => setConnected(String(status) === "SUBSCRIBED"));

    const commandsCh = supabase
      .channel("aqua-commands")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "device_commands",
          filter: `device_id=eq.${DEVICE_ID}`,
        },
        (payload: unknown) => {
          setCommands((payload as { new: DeviceCommand }).new as DeviceCommand);
        },
      )
      .subscribe();

    channelsRef.current = { telemetry, commands: commandsCh };
  }, []);

  const unsubscribe = useCallback(() => {
    Object.values(channelsRef.current).forEach((ch) => {
      if (ch) supabase?.removeChannel(ch);
    });
    channelsRef.current = { telemetry: null, commands: null };
  }, []);

  const startMockTicker = useCallback(() => {
    tickerRef.current = setInterval(() => {
      const r = simRef.current.next();
      setReadings((old) => [r, ...old].slice(0, 500));
      setLatest(r);
    }, 2000);
  }, []);

  const stopMockTicker = useCallback(() => {
    if (tickerRef.current) {
      clearInterval(tickerRef.current);
      tickerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (mode === "live" && isSupabaseConfigured && supabase) {
      stopMockTicker();
      unsubscribe();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchInitial().then(() => subscribe());
    } else {
      unsubscribe();
      stopMockTicker();
      setReadings(generateMockHistory(range, simRef.current));
      startMockTicker();
    }
    return () => {
      if (mode !== "live") stopMockTicker();
    };
  }, [mode, range, fetchInitial, subscribe, unsubscribe, startMockTicker, stopMockTicker]);

  const sendCommand = useCallback(
    async (patch: Partial<DeviceCommand>) => {
      const next: DeviceCommand = {
        ...(commands ?? defaultCommands()),
        ...patch,
        updated_at: new Date().toISOString(),
      };
      setCommands(next);
      if (mode === "live" && supabase) {
        try {
          await supabase.from("device_commands").upsert(next);
        } catch (err) {
          console.error("[AquaSense] command upsert failed:", err);
        }
      }
    },
    [commands, mode],
  );

  const triggerSample = useCallback(async () => {
    await sendCommand({ trigger_sample: true });
    setTimeout(() => sendCommand({ trigger_sample: false }), 2500);
  }, [sendCommand]);

  const filteredReadings = useMemo(() => {
    if (readings.length === 0) return [];
    // The history window is evaluated against "now" on each render; required here.
    // eslint-disable-next-line react-hooks/purity
    const cutoff = new Date(Date.now() - RANGE_SPAN_MS[range]);
    return readings.filter((r) => new Date(r.created_at) >= cutoff);
  }, [readings, range]);

  const exportCsv = useCallback(() => {
    const rows = readings.map((r) => ({
      id: r.id,
      device_id: r.device_id,
      created_at: r.created_at,
      chl_raw: r.chl_raw,
      chl_corrected: r.chl_corrected,
      chl_percentage: r.chl_percentage,
      turbidity_ntu: r.turbidity_ntu,
      tds_ppm: r.tds_ppm,
      temp_c: r.temp_c,
      battery_v: r.battery_v,
      battery_pct: r.battery_pct,
      particle_type: r.particle_type,
      ...(r.spectral_json ? r.spectral_json : {}),
    }));
    if (rows.length === 0) return;
    const headers = Object.keys(rows[0] as Record<string, unknown>);
    const escape = (v: unknown) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [
      headers.join(","),
      ...rows.map((row) => headers.map((h) => escape((row as Record<string, unknown>)[h])).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aqua-sense-telemetry-${DEVICE_ID}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [readings]);

  const value: AquaSenseContextValue = {
    mode,
    setMode: setModeState,
    readings,
    latest,
    commands,
    range,
    setRange,
    filteredReadings,
    connected,
    sendCommand,
    triggerSample,
    exportCsv,
  };

  return <CTX.Provider value={value}>{children}</CTX.Provider>;
}