import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api";
import { ValidationError } from "@/lib/errors";
import { requireAdmin } from "@/modules/auth/guards";
import { orderService } from "@/modules/orders/order.service";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    if (!UUID_REGEX.test(id)) throw new ValidationError("Invalid order id");
    await orderService.retryOrder(id, admin);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}