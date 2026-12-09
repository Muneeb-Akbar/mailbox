import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/api";
import { orderQuerySchema } from "@/lib/validation";
import { requireAdmin } from "@/modules/auth/guards";
import { orderService } from "@/modules/orders/order.service";

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const query = orderQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams)
    );
    const result = await orderService.listOrders(admin, query);
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}