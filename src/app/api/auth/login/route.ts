import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { authService } from "@/modules/auth/auth.service";
import { createSession } from "@/modules/auth/session";

export async function POST(request: NextRequest) {
  try {
    const input = loginSchema.parse(await request.json());
    const user = await authService.login(input);
    await createSession(user, input.rememberMe ?? false);
    return NextResponse.json({ user });
  } catch (error) {
    return errorResponse(error);
  }
}