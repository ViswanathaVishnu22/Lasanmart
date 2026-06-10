import { pool } from "./pool.js";

const DEFAULT_AD = {
  fileName: "summer-campaign.jpg",
  imageUrl:
    "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&auto=format&fit=crop",
  redirectUrl: "https://example.com/summer-campaign",
  sortOrder: 1,
};

/** Seeds a default ad poster when the table is empty. */
export const ensureSeedAds = async (): Promise<void> => {
  const count = await pool.query<{ count: string }>(`SELECT COUNT(*)::text AS count FROM ads`);
  if (Number(count.rows[0]?.count) > 0) return;

  await pool.query(
    `INSERT INTO ads (file_name, image_url, redirect_url, sort_order)
     VALUES ($1, $2, $3, $4)`,
    [DEFAULT_AD.fileName, DEFAULT_AD.imageUrl, DEFAULT_AD.redirectUrl, DEFAULT_AD.sortOrder],
  );

  console.log("[dev] Seeded default ad");
};
