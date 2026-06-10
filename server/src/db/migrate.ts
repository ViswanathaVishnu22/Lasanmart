import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./pool.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export const runMigrations = async (): Promise<void> => {
  const schemaPath = resolve(__dirname, "../../db/schema.sql");
  const sql = readFileSync(schemaPath, "utf8");
  await pool.query(sql);

  const migrationPath = resolve(__dirname, "../../db/migrations/001_auth_sessions.sql");
  const migrationSql = readFileSync(migrationPath, "utf8");
  await pool.query(migrationSql);

  const adminMigrationPath = resolve(__dirname, "../../db/migrations/002_admin_credentials.sql");
  const adminMigrationSql = readFileSync(adminMigrationPath, "utf8");
  await pool.query(adminMigrationSql);

  const securityMigrationPath = resolve(__dirname, "../../db/migrations/003_admin_security.sql");
  const securityMigrationSql = readFileSync(securityMigrationPath, "utf8");
  await pool.query(securityMigrationSql);

  const chatMigrationPath = resolve(__dirname, "../../db/migrations/004_chat.sql");
  const chatMigrationSql = readFileSync(chatMigrationPath, "utf8");
  await pool.query(chatMigrationSql);

  const staffMigrationPath = resolve(__dirname, "../../db/migrations/005_staff_team.sql");
  const staffMigrationSql = readFileSync(staffMigrationPath, "utf8");
  await pool.query(staffMigrationSql);

  const cartMigrationPath = resolve(__dirname, "../../db/migrations/006_cart_service_fields.sql");
  const cartMigrationSql = readFileSync(cartMigrationPath, "utf8");
  await pool.query(cartMigrationSql);

  const reviewsMigrationPath = resolve(__dirname, "../../db/migrations/007_service_reviews.sql");
  const reviewsMigrationSql = readFileSync(reviewsMigrationPath, "utf8");
  await pool.query(reviewsMigrationSql);

  const popularBundlesMigrationPath = resolve(
    __dirname,
    "../../db/migrations/008_popular_and_bundles.sql",
  );
  const popularBundlesMigrationSql = readFileSync(popularBundlesMigrationPath, "utf8");
  await pool.query(popularBundlesMigrationSql);

  const notificationsMigrationPath = resolve(
    __dirname,
    "../../db/migrations/009_notifications_extended.sql",
  );
  const notificationsMigrationSql = readFileSync(notificationsMigrationPath, "utf8");
  await pool.query(notificationsMigrationSql);

  console.log("[postgres] Schema ready");
};
