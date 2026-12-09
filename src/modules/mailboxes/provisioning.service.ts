import { prisma } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { orderService } from "@/modules/orders/order.service";
import { getProvider } from "@/modules/providers";

export class ProvisioningService {
  /**
   * Provisions every mailbox of a claimed (PROVISIONING) order.
   * The order ends ACTIVE when all mailboxes succeed, FAILED otherwise.
   * Unexpected errors also fail the order so it never stays stuck.
   */
  async processOrder(orderId: string): Promise<void> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { mailboxes: { orderBy: { email: "asc" } } },
    });
    if (!order) throw new NotFoundError("Order not found");

    const provider = getProvider(order.provider);
    let failed = 0;

    try {
      for (const mailbox of order.mailboxes) {
        if (mailbox.status === "ACTIVE") continue;
        const result = await provider.provision(mailbox.email);
        if (result.success) {
          await orderService.markMailbox(mailbox.id, "ACTIVE");
        } else {
          failed++;
          await orderService.markMailbox(mailbox.id, "FAILED", result.error);
        }
      }
      await orderService.transitionOrder(
        orderId,
        failed > 0 ? "FAILED" : "ACTIVE",
        null
      );
    } catch (error) {
      console.error(`[worker] unexpected error on order ${orderId}:`, error);
      try {
        await orderService.transitionOrder(orderId, "FAILED", null);
      } catch (transitionError) {
        console.error(
          `[worker] could not fail order ${orderId}:`,
          transitionError
        );
      }
    }
  }
}

export const provisioningService = new ProvisioningService();