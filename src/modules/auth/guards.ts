import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import { getSession, type SessionUser } from "@/modules/auth/session";

export async function requireUser(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new UnauthorizedError();
  return session;
}

export async function requireAdmin(): Promise<SessionUser> {
  const session = await requireUser();
  if (session.role !== "ADMIN") throw new ForbiddenError("Admins only");
  return session;
}