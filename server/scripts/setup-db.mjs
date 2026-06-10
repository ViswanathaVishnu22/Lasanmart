import pg from "pg";

const ADMIN_URL = process.env.ADMIN_DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/postgres";
const APP_URL = process.env.DATABASE_URL ?? "postgresql://lasanmart:lasanmart@localhost:5432/lasanmart";

const admin = new pg.Pool({ connectionString: ADMIN_URL });

try {
  const dbExists =
    (await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", ["lasanmart"])).rowCount > 0;
  if (!dbExists) {
    await admin.query("CREATE DATABASE lasanmart");
    console.log("[setup-db] Created database lasanmart");
  }

  const userExists =
    (await admin.query("SELECT 1 FROM pg_roles WHERE rolname = $1", ["lasanmart"])).rowCount > 0;
  if (!userExists) {
    await admin.query("CREATE USER lasanmart WITH PASSWORD 'lasanmart'");
    console.log("[setup-db] Created user lasanmart");
  }

  await admin.query("GRANT ALL PRIVILEGES ON DATABASE lasanmart TO lasanmart");
  await admin.query("ALTER DATABASE lasanmart OWNER TO lasanmart");
} finally {
  await admin.end();
}

const dbAdmin = new pg.Pool({
  connectionString: ADMIN_URL.replace(/\/postgres$/, "/lasanmart"),
});

try {
  await dbAdmin.query("GRANT ALL ON SCHEMA public TO lasanmart");
  await dbAdmin.query("GRANT CREATE ON SCHEMA public TO lasanmart");
  await dbAdmin.query("ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO lasanmart");
  await dbAdmin.query("ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO lasanmart");
  console.log("[setup-db] Schema permissions granted");
} finally {
  await dbAdmin.end();
}

const app = new pg.Pool({ connectionString: APP_URL });
try {
  await app.query("SELECT 1");
  console.log("[setup-db] App connection OK:", APP_URL.replace(/:[^:@/]+@/, ":****@"));
} finally {
  await app.end();
}
