import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/api";
import { requireAdmin } from "@/modules/auth/guards";
import { auditService } from "@/modules/audit/audit.service";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(20),
  orderId: z.string().uuid().optional(),
});

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const query = querySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams)
    );
    const result = await auditService.list(
      query.page,
      query.pageSize,
      query.orderId
    );
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}