import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api";
import { destroySession } from "@/modules/auth/session";

export async function POST() {
  try {
    await destroySession();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}