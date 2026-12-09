import { describe, expect, it } from "vitest";
import type { OrderStatus } from "@prisma/client";
import { ConflictError, ForbiddenError } from "@/lib/errors";
import {
  ORDER_TRANSITIONS,
  assertTransition,
  canTransition,
} from "@/modules/orders/state-machine";

const ALL: OrderStatus[] = ["PENDING", "PROVISIONING", "ACTIVE", "FAILED"];
const system = null;
const admin = { role: "ADMIN" as const };
const customer = { role: "CUSTOMER" as const };

describe("canTransition", () => {
  it("allows exactly the specified transitions", () => {
    const allowed = new Set([
      "PENDING->PROVISIONING",
      "PROVISIONING->ACTIVE",
      "PROVISIONING->FAILED",
      "FAILED->PENDING",
    ]);
    for (const from of ALL) {
      for (const to of ALL) {
        expect(canTransition(from, to)).toBe(allowed.has(`${from}->${to}`));
      }
    }
  });

  it("treats ACTIVE as terminal", () => {
    expect(ORDER_TRANSITIONS.ACTIVE).toHaveLength(0);
  });
});

describe("assertTransition", () => {
  it("accepts PENDING -> PROVISIONING for the system worker", () => {
    expect(() =>
      assertTransition("PENDING", "PROVISIONING", system)
    ).not.toThrow();
  });

  it("accepts PROVISIONING -> ACTIVE and PROVISIONING -> FAILED", () => {
    expect(() => assertTransition("PROVISIONING", "ACTIVE", system)).not.toThrow();
    expect(() => assertTransition("PROVISIONING", "FAILED", system)).not.toThrow();
  });

  it.each([
    ["PENDING", "ACTIVE"],
    ["PENDING", "FAILED"],
    ["PROVISIONING", "PENDING"],
    ["ACTIVE", "PENDING"],
    ["ACTIVE", "FAILED"],
    ["ACTIVE", "PROVISIONING"],
    ["FAILED", "ACTIVE"],
    ["FAILED", "PROVISIONING"],
    ["PENDING", "PENDING"],
    ["FAILED", "FAILED"],
  ] as [OrderStatus, OrderStatus][])(
    "rejects invalid transition %s -> %s with ConflictError",
    (from, to) => {
      expect(() => assertTransition(from, to, admin)).toThrow(ConflictError);
    }
  );

  it("allows FAILED -> PENDING for admins", () => {
    expect(() => assertTransition("FAILED", "PENDING", admin)).not.toThrow();
  });

  it("rejects FAILED -> PENDING for customers", () => {
    expect(() => assertTransition("FAILED", "PENDING", customer)).toThrow(
      ForbiddenError
    );
  });

  it("rejects FAILED -> PENDING for the system worker", () => {
    expect(() => assertTransition("FAILED", "PENDING", system)).toThrow(
      ForbiddenError
    );
  });
});