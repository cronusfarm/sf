import "dotenv/config";
import mqtt, { type MqttClient } from "mqtt";
import mysql from "mysql2/promise";

type SensorType = "temperature" | "humidity" | "ec" | "ph";

const UNITS: Record<SensorType, string> = {
  temperature: "°C",
  humidity: "%",
  ec: "mS/cm",
  ph: "pH",
};

function requireEnv(name: string): string {
  const v = process.env[name];
  if (v === undefined || v === "") {
    throw new Error(`Missing env: ${name}`);
  }
  return v;
}

function parseSensorPayload(
  raw: string
): { sensor: SensorType; value: number; device_id: string; ts: number } | null {
  try {
    const j = JSON.parse(raw) as Record<string, unknown>;
    const sensor = j.sensor;
    const value = j.value;
    const device_id =
      typeof j.device_id === "string" ? j.device_id : "arduino_uno_r4";
    const ts =
      typeof j.timestamp === "number" ? j.timestamp : Date.now();
    if (
      sensor === "temperature" ||
      sensor === "humidity" ||
      sensor === "ec" ||
      sensor === "ph"
    ) {
      if (typeof value === "number" && Number.isFinite(value)) {
        return { sensor, value, device_id, ts };
      }
    }
  } catch {
    /* not JSON single-sensor */
  }
  return null;
}

function parseAllPayload(
  raw: string
): Array<{ sensor: SensorType; value: number; device_id: string; ts: number }> {
  try {
    const j = JSON.parse(raw) as Record<string, unknown>;
    const device_id =
      typeof j.device_id === "string" ? j.device_id : "arduino_uno_r4";
    const ts =
      typeof j.timestamp === "number" ? j.timestamp : Date.now();
    const out: Array<{
      sensor: SensorType;
      value: number;
      device_id: string;
      ts: number;
    }> = [];
    const keys: SensorType[] = ["temperature", "humidity", "ec", "ph"];
    for (const k of keys) {
      const v = j[k];
      if (typeof v === "number" && Number.isFinite(v)) {
        out.push({ sensor: k, value: v, device_id, ts });
      }
    }
    return out;
  } catch {
    return [];
  }
}

function topicSuffix(topic: string): string {
  const parts = topic.split("/");
  return parts[parts.length - 1] ?? "";
}

async function main(): Promise<void> {
  const url = process.env.MQTT_URL ?? "mqtt://127.0.0.1:1883";
  const pool = mysql.createPool({
    host: requireEnv("MYSQL_HOST"),
    port: Number(process.env.MYSQL_PORT ?? "3306"),
    user: requireEnv("MYSQL_USER"),
    password: process.env.MYSQL_PASSWORD ?? "",
    database: requireEnv("MYSQL_DATABASE"),
    waitForConnections: true,
    connectionLimit: 5,
  });

  const client: MqttClient = mqtt.connect(url, {
    reconnectPeriod: 5000,
    clientId: `smartfarm-ingest-${Math.random().toString(36).slice(2, 10)}`,
  });

  client.on("connect", () => {
    client.subscribe(
      [
        "smartfarm/sensors/temperature",
        "smartfarm/sensors/humidity",
        "smartfarm/sensors/ec",
        "smartfarm/sensors/ph",
        "smartfarm/sensors/all",
      ],
      { qos: 1 },
      (err) => {
        if (err) console.error("subscribe error", err);
        else console.log("mqtt-ingest subscribed");
      }
    );
  });

  client.on("message", async (topic, payloadBuf) => {
    const raw = payloadBuf.toString("utf8");
    const suffix = topicSuffix(topic);

    const rows: Array<{
      sensor: SensorType;
      value: number;
      device_id: string;
    }> = [];

    if (suffix === "all") {
      for (const r of parseAllPayload(raw)) {
        rows.push({
          sensor: r.sensor,
          value: r.value,
          device_id: r.device_id,
        });
      }
    } else if (
      suffix === "temperature" ||
      suffix === "humidity" ||
      suffix === "ec" ||
      suffix === "ph"
    ) {
      const one = parseSensorPayload(raw);
      if (one) {
        rows.push({
          sensor: one.sensor,
          value: one.value,
          device_id: one.device_id,
        });
      } else {
        const n = Number.parseFloat(raw.trim());
        if (Number.isFinite(n)) {
          rows.push({
            sensor: suffix,
            value: n,
            device_id: "arduino_uno_r4",
          });
        }
      }
    }

    for (const row of rows) {
      try {
        await pool.execute(
          `INSERT INTO sensor_data (sensor_type, value, unit, device_id, metadata)
           VALUES (?, ?, ?, ?, JSON_OBJECT())`,
          [row.sensor, row.value, UNITS[row.sensor], row.device_id]
        );
      } catch (e) {
        console.error("insert sensor_data", e);
      }
    }
  });

  client.on("error", (e) => console.error("mqtt error", e));

  process.on("SIGINT", () => {
    client.end();
    void pool.end();
    process.exit(0);
  });
}

void main();
