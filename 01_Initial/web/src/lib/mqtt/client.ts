import mqtt, { type MqttClient } from "mqtt";

type MqttStatus = {
  connected: boolean;
  reconnecting: boolean;
  brokerUrl: string;
  clientId: string | null;
};

const DEFAULT_URL = "mqtt://127.0.0.1:1883";

function getBrokerUrl(): string {
  return (
    process.env.MQTT_BROKER_URL ??
    process.env.MQTT_URL ??
    DEFAULT_URL
  );
}

function getClientId(): string {
  if (process.env.MQTT_CLIENT_ID && process.env.MQTT_CLIENT_ID.length > 0) {
    return process.env.MQTT_CLIENT_ID;
  }
  return `smartfarm-web-${Math.random().toString(36).slice(2, 10)}`;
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

  const url = getBrokerUrl();
  const username = process.env.MQTT_USERNAME;
  const password = process.env.MQTT_PASSWORD;

  connecting = new Promise((resolve, reject) => {
    const client = mqtt.connect(url, {
      reconnectPeriod: 5000,
      username,
      password,
      clientId: getClientId(),
      clean: true,
    });

    client.once("connect", () => {
      cached = client;
      connecting = null;
      resolve(client);
    });
    client.once("error", (err) => {
      connecting = null;
      reject(err);
    });
  });

  return connecting;
}

export function getMqttStatus(): MqttStatus {
  return {
    connected: cached?.connected ?? false,
    reconnecting: cached?.reconnecting ?? false,
    brokerUrl: getBrokerUrl(),
    clientId: cached?.options.clientId ?? null,
  };
}

