import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const DOMAIN_REGEX =
  /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export const createOrderSchema = z.object({
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(DOMAIN_REGEX, "Enter a valid domain, e.g. example.com"),
  provider: z.enum(["GOOGLE", "MICROSOFT"], {
    message: "Select Google or Microsoft",
  }),
  mailboxCount: z
    .number({ message: "Enter a number" })
    .int("Must be a whole number")
    .min(1, "At least 1 mailbox")
    .max(50, "At most 50 mailboxes"),
  idempotencyKey: z.string().uuid("Invalid idempotency key"),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const orderQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(["PENDING", "PROVISIONING", "ACTIVE", "FAILED"]).optional(),
  provider: z.enum(["GOOGLE", "MICROSOFT"]).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(10),
});

export type OrderQuery = z.infer<typeof orderQuerySchema>;