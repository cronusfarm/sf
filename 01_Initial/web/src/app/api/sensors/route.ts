import { type RowDataPacket } from "mysql2";
import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import type { SensorRow, SensorType } from "@/types/sensor";

export const dynamic = "force-dynamic";

type LatestRow = RowDataPacket & {
  id: number;
  sensor_type: SensorType;
  value: string;
  unit: string;
  device_id: string;
  created_at: Date;
};

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const deviceId =
      searchParams.get("device_id") ??
      process.env.SMARTFARM_DEVICE_ID ??
      "arduino_uno_r4";

    const pool = getPool();
    const [rows] = await pool.execute<LatestRow[]>(
      `SELECT s.id, s.sensor_type, s.value, s.unit, s.device_id, s.created_at
       FROM sensor_data s
       INNER JOIN (
         SELECT sensor_type, MAX(created_at) AS mx
         FROM sensor_data
         WHERE device_id = ?
         GROUP BY sensor_type
       ) t ON s.sensor_type = t.sensor_type AND s.created_at = t.mx AND s.device_id = ?
       ORDER BY s.sensor_type`,
      [deviceId, deviceId]
    );

    const list: SensorRow[] = rows.map((r) => ({
      id: r.id,
      sensor_type: r.sensor_type,
      value: String(r.value),
      unit: r.unit,
      device_id: r.device_id,
      created_at: r.created_at,
    }));

    return NextResponse.json({ device_id: deviceId, sensors: list });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
