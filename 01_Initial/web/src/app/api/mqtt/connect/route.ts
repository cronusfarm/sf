import { NextResponse } from "next/server";
import { getMqttClient, getMqttStatus } from "@/lib/mqtt/client";

export const dynamic = "force-dynamic";

export async function POST(): Promise<NextResponse> {
  try {
    await getMqttClient();
    return NextResponse.json({
      ok: true,
      status: getMqttStatus(),
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

