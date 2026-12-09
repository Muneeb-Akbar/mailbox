import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/api";
import { createOrderSchema, orderQuerySchema } from "@/lib/validation";
import { requireUser } from "@/modules/auth/guards";
import { orderService } from "@/modules/orders/order.service";

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const input = createOrderSchema.parse(await request.json());
    const result = await orderService.createOrder(user.id, input);
    return NextResponse.json(
      { order: result.order, created: result.created },
      { status: result.created ? 201 : 200 }
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const query = orderQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams)
    );
    const result = await orderService.listOrders(user, query);
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}