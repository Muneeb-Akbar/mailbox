import { prisma } from "@/lib/db";
import { provisioningService } from "@/modules/mailboxes/provisioning.service";
import { orderRepository } from "@/modules/orders/order.repository";

const POLL_INTERVAL_MS = Number(process.env.WORKER_POLL_INTERVAL_MS ?? 2000);

let shuttingDown = false;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function log(message: string) {
  console.log(`[worker ${new Date().toISOString()}] ${message}`);
}

async function main() {
  log(`started (poll interval ${POLL_INTERVAL_MS}ms)`);

  while (!shuttingDown) {
    try {
      const claimed = await orderRepository.claimNextPending(null);
      if (!claimed) {
        await sleep(POLL_INTERVAL_MS);
        continue;
      }
      log(`claimed order ${claimed.id} (PENDING -> PROVISIONING)`);
      await provisioningService.processOrder(claimed.id);
      const order = await prisma.order.findUnique({
        where: { id: claimed.id },
        select: { status: true, domain: true, mailboxCount: true },
      });
      log(
        `finished order ${claimed.id} (${order?.domain}, ${order?.mailboxCount} mailboxes) -> ${order?.status}`
      );
    } catch (error) {
      console.error("[worker] loop error:", error);
      await sleep(POLL_INTERVAL_MS);
    }
  }

  await prisma.$disconnect();
  log("stopped");
}

const shutdown = () => {
  log("shutdown requested, finishing current order...");
  shuttingDown = true;
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

main().catch((error) => {
  console.error("[worker] fatal:", error);
  process.exit(1);
});