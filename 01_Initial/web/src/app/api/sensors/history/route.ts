import { type RowDataPacket } from "mysql2";
import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import type { SensorType } from "@/types/sensor";

export const dynamic = "force-dynamic";

type HistRow = RowDataPacket & {
  created_at: Date;
  value: string;
};

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const deviceId =
      searchParams.get("device_id") ??
      process.env.SMARTFARM_DEVICE_ID ??
      "arduino_uno_r4";
    const sensorType = searchParams.get("sensor_type") as SensorType | null;
    const limit = Math.min(
      500,
      Math.max(1, Number(searchParams.get("limit") ?? "120"))
    );

    const valid: SensorType[] = ["temperature", "humidity", "ec", "ph"];
    if (!sensorType || !valid.includes(sensorType)) {
      return NextResponse.json(
        { error: "sensor_type required (temperature|humidity|ec|ph)" },
        { status: 400 }
      );
    }

    const pool = getPool();
    const [rows] = await pool.execute<HistRow[]>(
      `SELECT value, created_at FROM sensor_data
       WHERE device_id = ? AND sensor_type = ?
       ORDER BY created_at DESC
       LIMIT ?`,
      [deviceId, sensorType, limit]
    );

    const points = [...rows]
      .reverse()
      .map((r) => ({
        t: r.created_at.toISOString(),
        value: Number.parseFloat(String(r.value)),
      }))
      .filter((p) => Number.isFinite(p.value));

    return NextResponse.json({
      sensor_type: sensorType,
      device_id: deviceId,
      points,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
