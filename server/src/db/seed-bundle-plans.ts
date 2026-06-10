import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./pool.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const DEFAULT_BUNDLES = [
  {
    name: "Basic Plan",
    description: "Perfect for small businesses starting their digital journey",
    imageUrl: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=400&fit=crop",
    services: [
      "Social media management (4 platforms) Facebook, Instagram, Youtube, whatsapp",
      "Comprehensive SEO optimization",
      "Bi Weekly performance reports",
      "Content creation (10 posts, 5 Reels) Customised reels editing",
      "Paid advertising management",
      "Camera Shoot - 1 AD video",
      "voice overs, conversational video, AI videos",
    ],
    isPopular: false,
  },
  {
    name: "Premium Plan",
    description: "Advanced marketing for growing businesses",
    imageUrl: "https://images.unsplash.com/photo-1553877522-43269d4ea984?w=800&h=400&fit=crop",
    services: [
      "Social media management (4 platforms) Facebook, Instagram, Youtube, whatsapp",
      "Advanced SEO optimization",
      "weekly performance reports",
      "Content Creation (5 posters, 15 Reels with thumbnails, 15 YT shorts)",
      "Paid Advertising Management",
      "Camera shoot",
      "Performance Marketing",
    ],
    isPopular: true,
  },
  {
    name: "Brand Builder",
    description: "Complete brand building solution for established businesses",
    imageUrl: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&h=400&fit=crop",
    services: [
      "Social media management (5 platforms) Facebook, Instagram, Youtube, whatsapp, LinkedIn",
      "Advanced SEO optimization",
      "Weekly performance reports",
      "Content creation (20 posts, 15 Reels with thumbnails and 20 YT Shorts)",
      "Paid advertising management",
      "Camera Shoot, Drone Shoot",
      "Performance Marketing",
    ],
    isPopular: false,
  },
  {
    name: "Success Plan",
    description: "Comprehensive marketing with influencer reach",
    imageUrl: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&h=400&fit=crop",
    services: [
      "Social media management (4 platforms) Facebook, Instagram, Youtube, whatsapp",
      "Comprehensive SEO optimization",
      "Bi Weekly performance reports",
      "Content creation (15 posts, 10 Reels) Customised reels editing",
      "Paid advertising management",
      "Camera Shoot - 1 AD video",
      "Influencer, Music, Hook, Trending & voice overs, conversational video, AI videos",
    ],
    isPopular: false,
  },
];

/** Seeds bundle plans when the table is empty. */
export const ensureSeedBundlePlans = async (): Promise<void> => {
  const countResult = await pool.query<{ count: string }>(`SELECT COUNT(*)::text AS count FROM bundle_plans`);
  if (Number(countResult.rows[0]?.count ?? 0) > 0) return;

  const seedPath = resolve(__dirname, "../../db/bundle-plans-seed.json");
  let bundles = DEFAULT_BUNDLES;
  try {
    const raw = readFileSync(seedPath, "utf8");
    const parsed = JSON.parse(raw) as typeof DEFAULT_BUNDLES;
    if (Array.isArray(parsed) && parsed.length > 0) bundles = parsed;
  } catch {
    // use DEFAULT_BUNDLES
  }

  for (let i = 0; i < bundles.length; i++) {
    const bundle = bundles[i];
    await pool.query(
      `INSERT INTO bundle_plans (name, description, image_url, services, is_popular, sort_order)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6)`,
      [
        bundle.name,
        bundle.description,
        bundle.imageUrl,
        JSON.stringify(bundle.services),
        bundle.isPopular,
        i + 1,
      ],
    );
  }

  await pool.query(
    `SELECT setval(pg_get_serial_sequence('bundle_plans', 'id'), (SELECT MAX(id) FROM bundle_plans))`,
  );

  console.log("[seed] Bundle plans ready");
};
