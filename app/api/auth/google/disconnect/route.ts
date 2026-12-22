import { NextResponse } from "next/server";
import { clearDriveRecord } from "@/lib/drive/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  await clearDriveRecord();
  return NextResponse.redirect(
    `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3001"}/settings/drive`,
    { status: 303 }
  );
}
