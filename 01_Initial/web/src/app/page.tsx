"use client";

import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useCallback, useEffect, useState } from "react";

type Sensor = {
  sensor_type: string;
  value: string;
  unit: string;
};

type SensorsRes = { sensors: Sensor[]; device_id: string };

type Point = { t: string; value: number };

export default function DashboardPage(): React.ReactElement {
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [deviceId, setDeviceId] = useState<string>("");
  const [err, setErr] = useState<string | null>(null);
  const [chartSensor, setChartSensor] = useState<"temperature" | "humidity">(
    "temperature"
  );
  const [points, setPoints] = useState<Point[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSensors = useCallback(async () => {
    try {
      const r = await fetch("/api/sensors", { cache: "no-store" });
      const j = (await r.json()) as SensorsRes & { error?: string };
      if (!r.ok) {
        setErr(j.error ?? "sensors failed");
        return;
      }
      setErr(null);
      setSensors(j.sensors);
      setDeviceId(j.device_id);
    } catch {
      setErr("network error");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async (st: "temperature" | "humidity") => {
    try {
      const r = await fetch(
        `/api/sensors/history?sensor_type=${st}&limit=60`,
        { cache: "no-store" }
      );
      const j = (await r.json()) as { points: Point[]; error?: string };
      if (r.ok && Array.isArray(j.points)) {
        setPoints(j.points);
      }
    } catch {
      /* TODO: toast */
    }
  }, []);

  useEffect(() => {
    void loadSensors();
    const id = setInterval(() => void loadSensors(), 5000);
    return () => clearInterval(id);
  }, [loadSensors]);

  useEffect(() => {
    void loadHistory(chartSensor);
  }, [chartSensor, loadHistory]);

  async function act(
    actuatorType: "led" | "pump" | "fan1" | "fan2",
    action: "on" | "off",
    value?: number
  ): Promise<void> {
    setErr(null);
    const body: Record<string, unknown> = { actuatorType, action };
    if (value !== undefined) body.value = value;
    const r = await fetch("/api/actuators", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = (await r.json()) as { error?: string };
    if (!r.ok) setErr(j.error ?? "actuator failed");
  }

  const labels: Record<string, string> = {
    temperature: "온도",
    humidity: "습도",
    ec: "EC",
    ph: "pH",
  };

  return (
    <main className="mx-auto max-w-5xl p-6">
      <header className="mb-8 border-b border-slate-800 pb-4">
        <h1 className="text-2xl font-semibold tracking-tight text-emerald-400">
          SmartFarm 대시보드
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          device: {deviceId || "—"} · MQTT → MySQL · 5초 갱신
        </p>
      </header>

      {err !== null && (
        <div className="mb-4 rounded-lg border border-red-900 bg-red-950/50 px-4 py-2 text-sm text-red-200">
          {err}
        </div>
      )}

      <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading && sensors.length === 0 ? (
          <p className="text-slate-500">로딩…</p>
        ) : (
          sensors.map((s) => (
            <div
              key={s.sensor_type}
              className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg"
            >
              <div className="text-xs uppercase tracking-wider text-slate-500">
                {labels[s.sensor_type] ?? s.sensor_type}
              </div>
              <div className="mt-1 text-2xl font-mono font-semibold text-white">
                {s.value}
                <span className="ml-1 text-sm font-normal text-slate-400">
                  {s.unit}
                </span>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="mb-8 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="mb-3 flex gap-2">
          <button
            type="button"
            onClick={() => setChartSensor("temperature")}
            className={`rounded px-3 py-1 text-sm ${
              chartSensor === "temperature"
                ? "bg-emerald-600 text-white"
                : "bg-slate-800 text-slate-300"
            }`}
          >
            온도 추이
          </button>
          <button
            type="button"
            onClick={() => setChartSensor("humidity")}
            className={`rounded px-3 py-1 text-sm ${
              chartSensor === "humidity"
                ? "bg-emerald-600 text-white"
                : "bg-slate-800 text-slate-300"
            }`}
          >
            습도 추이
          </button>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points}>
              <XAxis
                dataKey="t"
                tick={{ fontSize: 10, fill: "#94a3b8" }}
                tickFormatter={(v: string) =>
                  new Date(v).toLocaleTimeString("ko-KR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                }
              />
              <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
              <Tooltip
                labelFormatter={(v) => new Date(String(v)).toLocaleString("ko-KR")}
                contentStyle={{
                  background: "#1e293b",
                  border: "1px solid #334155",
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#34d399"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <h2 className="mb-3 text-sm font-medium text-slate-300">액츄에이터</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void act("led", "on", 80)}
            className="rounded bg-amber-600 px-3 py-2 text-sm text-white hover:bg-amber-500"
          >
            LED ON 80%
          </button>
          <button
            type="button"
            onClick={() => void act("led", "off")}
            className="rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600"
          >
            LED OFF
          </button>
          <button
            type="button"
            onClick={() => void act("pump", "on")}
            className="rounded bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-500"
          >
            펌프 ON
          </button>
          <button
            type="button"
            onClick={() => void act("pump", "off")}
            className="rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600"
          >
            펌프 OFF
          </button>
          <button
            type="button"
            onClick={() => void act("fan1", "on")}
            className="rounded bg-cyan-600 px-3 py-2 text-sm text-white hover:bg-cyan-500"
          >
            팬1 ON
          </button>
          <button
            type="button"
            onClick={() => void act("fan1", "off")}
            className="rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600"
          >
            팬1 OFF
          </button>
          <button
            type="button"
            onClick={() => void act("fan2", "on")}
            className="rounded bg-cyan-600 px-3 py-2 text-sm text-white hover:bg-cyan-500"
          >
            팬2 ON
          </button>
          <button
            type="button"
            onClick={() => void act("fan2", "off")}
            className="rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600"
          >
            팬2 OFF
          </button>
        </div>
      </section>
    </main>
  );
}
