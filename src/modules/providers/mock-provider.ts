import type { Provider } from "@prisma/client";
import type {
  MailboxProvider,
  ProvisionResult,
} from "@/modules/providers/mailbox-provider";

export interface MockProviderOptions {
  minDelayMs?: number;
  maxDelayMs?: number;
  failureRate?: number;
  rng?: () => number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Simulated provider: each provisioning call takes a few seconds and
 * fails with ~20% probability. No real external APIs are called.
 */
export abstract class MockMailboxProvider implements MailboxProvider {
  abstract readonly provider: Provider;
  protected abstract readonly errorPrefix: string;

  private readonly minDelayMs: number;
  private readonly maxDelayMs: number;
  private readonly failureRate: number;
  private readonly rng: () => number;

  constructor(options: MockProviderOptions = {}) {
    this.minDelayMs = options.minDelayMs ?? 1000;
    this.maxDelayMs = options.maxDelayMs ?? 3000;
    this.failureRate = options.failureRate ?? 0.2;
    this.rng = options.rng ?? Math.random;
  }

  async provision(email: string): Promise<ProvisionResult> {
    const delay =
      this.minDelayMs + this.rng() * (this.maxDelayMs - this.minDelayMs);
    await sleep(delay);
    if (this.rng() < this.failureRate) {
      return {
        success: false,
        error: `${this.errorPrefix}: provisioning failed for ${email} (simulated upstream error)`,
      };
    }
    return { success: true };
  }
}