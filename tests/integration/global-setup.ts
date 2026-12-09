import EmbeddedPostgres from "embedded-postgres";
import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import { join } from "node:path";

const DATA_DIR = join(process.cwd(), ".pgdata-test");
const PORT = 5434;
const DATABASE_URL = `postgresql://postgres:postgres@localhost:${PORT}/mailbox_test`;

export default async function setup() {
  rmSync(DATA_DIR, { recursive: true, force: true });

  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: "postgres",
    password: "postgres",
    port: PORT,
    persistent: true,
  });

  await pg.initialise();
  await pg.start();
  await pg.createDatabase("mailbox_test");

  process.env.DATABASE_URL = DATABASE_URL;
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL },
    stdio: "inherit",
  });

  return async () => {
    await pg.stop();
    rmSync(DATA_DIR, { recursive: true, force: true });
  };
}