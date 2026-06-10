import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./pool.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

interface SeedCategory {
  id: number;
  name: string;
  icon: string;
  color: string;
  isActive: boolean;
}

interface SeedService {
  id: number;
  name: string;
  categoryId: number;
  description: string;
  image: string;
  packages: unknown[];
  isActive: boolean;
}

/** Seeds categories and services from catalog-seed.json when tables are empty. */
export const ensureSeedCatalog = async (): Promise<void> => {
  const count = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM service_categories`,
  );
  if (Number(count.rows[0]?.count) > 0) return;

  const seedPath = resolve(__dirname, "../../db/catalog-seed.json");
  const raw = readFileSync(seedPath, "utf8");
  const { categories, services } = JSON.parse(raw) as {
    categories: SeedCategory[];
    services: SeedService[];
  };

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    for (const [index, category] of categories.entries()) {
      await client.query(
        `INSERT INTO service_categories (id, name, icon, color, is_active, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [category.id, category.name, category.icon, category.color, category.isActive, index + 1],
      );
    }

    await client.query(
      `SELECT setval(pg_get_serial_sequence('service_categories', 'id'), (SELECT MAX(id) FROM service_categories))`,
    );

    for (const [index, service] of services.entries()) {
      await client.query(
        `INSERT INTO catalog_services (
          id, category_id, name, description, image_url, packages, is_active, sort_order
        ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)`,
        [
          service.id,
          service.categoryId,
          service.name,
          service.description,
          service.image,
          JSON.stringify(service.packages),
          service.isActive,
          index + 1,
        ],
      );
    }

    await client.query(
      `SELECT setval(pg_get_serial_sequence('catalog_services', 'id'), (SELECT MAX(id) FROM catalog_services))`,
    );

    await client.query("COMMIT");
    console.log(`[dev] Seeded ${categories.length} categories and ${services.length} services`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
