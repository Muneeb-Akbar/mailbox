import { MockMailboxProvider, type MockProviderOptions } from "@/modules/providers/mock-provider";

export class MicrosoftMailboxProvider extends MockMailboxProvider {
  readonly provider = "MICROSOFT" as const;
  protected readonly errorPrefix = "Microsoft 365";

  constructor(options?: MockProviderOptions) {
    super(options);
  }
}