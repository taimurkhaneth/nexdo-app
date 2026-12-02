import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { storageStatus } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await isAdmin();
  return NextResponse.json({ admin, storage: admin ? storageStatus() : undefined });
}
