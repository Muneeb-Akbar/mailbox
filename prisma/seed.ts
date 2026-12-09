import { PrismaClient, Role } from "@prisma/client";
import { PrismaPostgresAdapter } from "@prisma/adapter-ppg";
import { hash } from "bcryptjs";

const url = process.env.DATABASE_URL ?? "";
const prisma = url.includes("db.prisma.io")
  ? new PrismaClient({
      adapter: new PrismaPostgresAdapter({ connectionString: url }),
    })
  : new PrismaClient({
      datasourceUrl: process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL,
    });

async function main() {
  const accounts = [
    {
      email: "admin@example.com",
      password: "Admin123!",
      name: "Admin User",
      role: Role.ADMIN,
    },
    {
      email: "customer@example.com",
      password: "Customer123!",
      name: "Customer User",
      role: Role.CUSTOMER,
    },
  ];

  for (const account of accounts) {
    const passwordHash = await hash(account.password, 12);
    await prisma.user.upsert({
      where: { email: account.email },
      update: {},
      create: {
        email: account.email,
        passwordHash,
        name: account.name,
        role: account.role,
      },
    });
    console.log(`Seeded ${account.role}: ${account.email}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());