import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { runMigrations } from "./db/migrate.js";
import { ensureDevSeedUsers } from "./db/seed-dev-users.js";
import { ensureSeedOffers } from "./db/seed-offers.js";
import { ensureSeedAds } from "./db/seed-ads.js";
import { ensureSeedCatalog } from "./db/seed-catalog.js";
import { ensureSeedBundlePlans } from "./db/seed-bundle-plans.js";
import { ensureAdminCredentials } from "./db/seed-admin-credentials.js";
import { pool } from "./db/pool.js";

// Side-effect: initialises Firebase Admin (auth only) on import
import "./config/firebase-admin.js";

const start = async (): Promise<void> => {
  await pool.query("SELECT 1");
  console.log("[postgres] Connected");

  await runMigrations();
  await ensureDevSeedUsers();
  await ensureSeedOffers();
  await ensureSeedAds();
  await ensureSeedCatalog();
  await ensureSeedBundlePlans();
  await ensureAdminCredentials();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[lasanmart-api] listening on http://localhost:${env.port}`);
    console.log(`[lasanmart-api] health → http://localhost:${env.port}/api/v1/health`);
  });
};

start().catch((error) => {
  console.error("[lasanmart-api] Failed to start", error);
  process.exit(1);
});
