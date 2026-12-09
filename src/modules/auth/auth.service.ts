import { compare } from "bcryptjs";
import { prisma } from "@/lib/db";
import { UnauthorizedError } from "@/lib/errors";
import type { LoginInput } from "@/lib/validation";
import type { SessionUser } from "@/modules/auth/session";

// Compared against when the user does not exist so response timing
// does not reveal whether an email is registered.
const DUMMY_HASH =
  "$2b$12$VbeGEpN2BY/JoYlqosGT1e5HkWQm3yUxNRDHIam5Ily9OX.Qz9.Wi";

export class AuthService {
  async login(input: LoginInput): Promise<SessionUser> {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
    });
    const valid = await compare(
      input.password,
      user?.passwordHash ?? DUMMY_HASH
    );
    if (!user || !valid) {
      throw new UnauthorizedError("Invalid email or password");
    }
    return { id: user.id, email: user.email, name: user.name, role: user.role };
  }

  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
    });
    if (!user) throw new UnauthorizedError();
    return user;
  }
}

export const authService = new AuthService();