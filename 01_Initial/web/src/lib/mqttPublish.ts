import { getMqttClient } from "@/lib/mqtt/client";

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
