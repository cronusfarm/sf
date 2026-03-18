export type SensorType = "temperature" | "humidity" | "ec" | "ph";

export type SensorRow = {
  id: number;
  sensor_type: SensorType;
  value: string;
  unit: string;
  device_id: string;
  created_at: Date;
};
