import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { join } from "node:path";

const DATA_DIR = join(process.cwd(), ".pgdata");
const PORT = 5433;

const pg = new EmbeddedPostgres({
  databaseDir: DATA_DIR,
  user: "postgres",
  password: "postgres",
  port: PORT,
  persistent: true,
});

if (!existsSync(join(DATA_DIR, "PG_VERSION"))) {
  console.log("Initialising PostgreSQL data directory...");
  await pg.initialise();
}

await pg.start();
console.log(`PostgreSQL running on port ${PORT}`);

try {
  await pg.createDatabase("mailbox");
  console.log('Created database "mailbox"');
} catch (err) {
  if (!String(err).includes("already exists")) throw err;
}

console.log("Connection: postgresql://postgres:postgres@localhost:5433/mailbox");
console.log("Press Ctrl+C to stop.");

const shutdown = async () => {
  console.log("Stopping PostgreSQL...");
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);