import { MockMailboxProvider, type MockProviderOptions } from "@/modules/providers/mock-provider";

export class GoogleMailboxProvider extends MockMailboxProvider {
  readonly provider = "GOOGLE" as const;
  protected readonly errorPrefix = "Google Workspace";

  constructor(options?: MockProviderOptions) {
    super(options);
  }
}