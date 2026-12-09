import type { Provider } from "@prisma/client";
import { GoogleMailboxProvider } from "@/modules/providers/google-provider";
import { MicrosoftMailboxProvider } from "@/modules/providers/microsoft-provider";
import type { MailboxProvider } from "@/modules/providers/mailbox-provider";

const registry: Record<Provider, MailboxProvider> = {
  GOOGLE: new GoogleMailboxProvider(),
  MICROSOFT: new MicrosoftMailboxProvider(),
};

export function getProvider(provider: Provider): MailboxProvider {
  return registry[provider];
}

export type { MailboxProvider, ProvisionResult } from "@/modules/providers/mailbox-provider";