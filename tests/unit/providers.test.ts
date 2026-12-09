import { describe, expect, it } from "vitest";
import { getProvider } from "@/modules/providers";
import { GoogleMailboxProvider } from "@/modules/providers/google-provider";
import { MicrosoftMailboxProvider } from "@/modules/providers/microsoft-provider";

describe("provider strategy registry", () => {
  it("returns the Google strategy for GOOGLE", () => {
    expect(getProvider("GOOGLE").provider).toBe("GOOGLE");
  });

  it("returns the Microsoft strategy for MICROSOFT", () => {
    expect(getProvider("MICROSOFT").provider).toBe("MICROSOFT");
  });
});

describe("mock providers", () => {
  it("succeeds when failure rate is 0", async () => {
    const provider = new GoogleMailboxProvider({
      minDelayMs: 0,
      maxDelayMs: 0,
      failureRate: 0,
    });
    const result = await provider.provision("mailbox1@acme.com");
    expect(result.success).toBe(true);
  });

  it("fails with an error message when failure rate is 1", async () => {
    const provider = new MicrosoftMailboxProvider({
      minDelayMs: 0,
      maxDelayMs: 0,
      failureRate: 1,
    });
    const result = await provider.provision("mailbox1@acme.com");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("mailbox1@acme.com");
      expect(result.error).toContain("Microsoft 365");
    }
  });
});