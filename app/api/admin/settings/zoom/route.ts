import { NextResponse } from "next/server";
import { getZoomSettings, setZoomSettings } from "@/lib/modules/admin-settings/zoom-repository";

export async function GET() {
  const data = await getZoomSettings();

  return NextResponse.json({
    ok: true,
    data,
  });
}

export async function POST(req: Request) {
  const body = await req.json();

  await setZoomSettings(body);

  return NextResponse.json({
    ok: true,
  });
}