import { pool } from "./pool.js";

const DEFAULT_OFFERS = [
  {
    heading: "Grow Your Business",
    description: "Get 50% OFF on your first marketing service",
    buttonText: "Book Now",
    backgroundColor: "from-blue-600 to-blue-800",
    sortOrder: 1,
  },
  {
    heading: "Social Media Marketing",
    description: "Professional social media management starting ₹8,999/month",
    buttonText: "Explore",
    backgroundColor: "from-purple-600 to-purple-800",
    sortOrder: 2,
  },
  {
    heading: "Free Marketing Consultation",
    description: "Get expert advice for your business growth",
    buttonText: "Get Started",
    backgroundColor: "from-pink-600 to-pink-800",
    sortOrder: 3,
  },
];

/** Seeds default carousel offers when the table is empty. */
export const ensureSeedOffers = async (): Promise<void> => {
  const count = await pool.query<{ count: string }>(`SELECT COUNT(*)::text AS count FROM offers`);
  if (Number(count.rows[0]?.count) > 0) return;

  for (const offer of DEFAULT_OFFERS) {
    await pool.query(
      `INSERT INTO offers (heading, description, button_text, background_color, sort_order)
       VALUES ($1, $2, $3, $4, $5)`,
      [offer.heading, offer.description, offer.buttonText, offer.backgroundColor, offer.sortOrder],
    );
  }

  console.log("[dev] Seeded default offers");
};
