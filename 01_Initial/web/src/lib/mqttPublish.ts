import mqtt, { type MqttClient } from "mqtt";

function getUrl(): string {
  return process.env.MQTT_URL ?? "mqtt://127.0.0.1:1883";
}

let cached: MqttClient | null = null;
let connecting: Promise<MqttClient> | null = null;

export function getMqttClient(): Promise<MqttClient> {
  if (cached !== null && cached.connected) {
    return Promise.resolve(cached);
  }
  if (connecting !== null) {
    return connecting;
  }
  connecting = new Promise((resolve, reject) => {
    const c = mqtt.connect(getUrl(), {
      reconnectPeriod: 3000,
      clientId: `smartfarm-api-${Math.random().toString(36).slice(2, 10)}`,
    });
    c.once("connect", () => {
      cached = c;
      connecting = null;
      resolve(c);
    });
    c.once("error", (err) => {
      connecting = null;
      reject(err);
    });
  });
  return connecting;
}

export async function publishActuator(
  topicSuffix: "led" | "pump" | "fan1" | "fan2",
  payload: Record<string, unknown>
): Promise<void> {
  const c = await getMqttClient();
  const topic = `smartfarm/actuators/${topicSuffix}`;
  await new Promise<void>((resolve, reject) => {
    c.publish(topic, JSON.stringify(payload), { qos: 1 }, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}
