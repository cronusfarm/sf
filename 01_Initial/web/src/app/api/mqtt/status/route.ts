import { NextResponse } from "next/server";
import { getMqttStatus } from "@/lib/mqtt/client";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  return NextResponse.json(getMqttStatus());
}

