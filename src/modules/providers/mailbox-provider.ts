import type { Provider } from "@prisma/client";

export type ProvisionResult =
  | { success: true }
  | { success: false; error: string };

export interface MailboxProvider {
  readonly provider: Provider;
  provision(email: string): Promise<ProvisionResult>;
}