import { type ResultSetHeader } from "mysql2";
import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { publishActuator } from "@/lib/mqttPublish";
import type { ActuatorAction, ActuatorType } from "@/types/actuator";

export const dynamic = "force-dynamic";

type Body = {
  actuatorType: ActuatorType;
  action: ActuatorAction;
  value?: number;
  deviceId?: string;
};

function isActuatorType(s: string): s is ActuatorType {
  return s === "led" || s === "pump" || s === "fan1" || s === "fan2";
}

function isAction(s: string): s is ActuatorAction {
  return s === "on" || s === "off" || s === "set";
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = (await request.json()) as unknown;
    if (body === null || typeof body !== "object") {
      return NextResponse.json({ error: "invalid body" }, { status: 400 });
    }
    const b = body as Body;
    const at = b.actuatorType;
    const act = b.action;
    if (typeof at !== "string" || !isActuatorType(at)) {
      return NextResponse.json({ error: "actuatorType invalid" }, { status: 400 });
    }
    if (typeof act !== "string" || !isAction(act)) {
      return NextResponse.json({ error: "action invalid" }, { status: 400 });
    }

    const deviceId =
      typeof b.deviceId === "string" && b.deviceId.length > 0
        ? b.deviceId
        : (process.env.SMARTFARM_DEVICE_ID ?? "arduino_uno_r4");

    let state = false;
    let brightness: number | null = null;
    if (act === "on") {
      state = true;
      brightness = at === "led" ? (typeof b.value === "number" ? b.value : 100) : null;
    } else if (act === "off") {
      state = false;
      brightness = at === "led" ? 0 : null;
    } else if (act === "set" && at === "led") {
      if (typeof b.value !== "number" || b.value < 0 || b.value > 100) {
        return NextResponse.json(
          { error: "value 0-100 for led set" },
          { status: 400 }
        );
      }
      state = b.value > 0;
      brightness = Math.round(b.value);
    } else if (act === "set") {
      return NextResponse.json(
        { error: "set only supported for led" },
        { status: 400 }
      );
    }

    const pool = getPool();
    const [header] = await pool.execute<ResultSetHeader>(
      `INSERT INTO actuator_control (actuator_type, action, value, state, device_id, metadata)
       VALUES (?, ?, ?, ?, ?, JSON_OBJECT())`,
      [
        at,
        act,
        brightness,
        state ? 1 : 0,
        deviceId,
      ]
    );
    const insertId = Number(header.insertId);

    const ts = Date.now();
    if (at === "led") {
      await publishActuator("led", {
        state,
        brightness: brightness ?? (state ? 100 : 0),
        timestamp: ts,
      });
    } else {
      await publishActuator(at, { state, timestamp: ts });
    }

    await pool.execute(
      `INSERT INTO actuator_status (actuator_type, state, value, device_id, last_control_id)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         state = VALUES(state),
         value = VALUES(value),
         device_id = VALUES(device_id),
         last_control_id = VALUES(last_control_id),
         updated_at = CURRENT_TIMESTAMP(3)`,
      [
        at,
        state ? 1 : 0,
        at === "led" ? (brightness ?? 0) : 0,
        deviceId,
        insertId,
      ]
    );

    return NextResponse.json({
      ok: true,
      actuatorType: at,
      action: act,
      controlId: insertId,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
