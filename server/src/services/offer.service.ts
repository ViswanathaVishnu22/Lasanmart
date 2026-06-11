import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { notifyAllBusinessOwners } from "./notification.service.js";

export interface OfferRecord {
  id: number;
  heading: string;
  description: string;
  buttonText: string;
  backgroundColor: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

interface OfferRow {
  id: number;
  heading: string;
  description: string;
  button_text: string;
  background_color: string;
  is_active: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

const toOffer = (row: OfferRow): OfferRecord => ({
  id: row.id,
  heading: row.heading,
  description: row.description,
  buttonText: row.button_text,
  backgroundColor: row.background_color,
  isActive: row.is_active,
  sortOrder: row.sort_order,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const listOffers = async (activeOnly = false): Promise<OfferRecord[]> => {
  const result = await pool.query<OfferRow>(
    activeOnly
      ? `SELECT * FROM offers WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC`
      : `SELECT * FROM offers ORDER BY sort_order ASC, id ASC`,
  );
  return result.rows.map(toOffer);
};

export const getOfferById = async (id: number): Promise<OfferRecord | null> => {
  const result = await pool.query<OfferRow>(`SELECT * FROM offers WHERE id = $1`, [id]);
  return result.rows[0] ? toOffer(result.rows[0]) : null;
};

export const createOffer = async (input: {
  heading: string;
  description: string;
  buttonText: string;
  backgroundColor: string;
}): Promise<OfferRecord> => {
  const sortResult = await pool.query<{ next_order: number }>(
    `SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM offers`,
  );
  const sortOrder = sortResult.rows[0]?.next_order ?? 1;

  const result = await pool.query<OfferRow>(
    `INSERT INTO offers (heading, description, button_text, background_color, sort_order)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [input.heading, input.description, input.buttonText, input.backgroundColor, sortOrder],
  );
  const offer = toOffer(result.rows[0]);

  await notifyAllBusinessOwners({
    type: "offer",
    title: "New Offer",
    body: `${offer.heading} — check it out on the home page.`,
    link: "/business",
    senderName: "LaSan Mart",
    relatedEntityId: String(offer.id),
    relatedEntityType: "offer",
    metadata: { source: "system", action: "created", heading: offer.heading },
  });

  return offer;
};

export const updateOffer = async (
  id: number,
  input: {
    heading: string;
    description: string;
    buttonText: string;
    backgroundColor: string;
  },
): Promise<OfferRecord> => {
  const result = await pool.query<OfferRow>(
    `UPDATE offers
     SET heading = $2,
         description = $3,
         button_text = $4,
         background_color = $5,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id, input.heading, input.description, input.buttonText, input.backgroundColor],
  );
  if (!result.rows[0]) throw new ApiError(404, "Offer not found");
  const offer = toOffer(result.rows[0]);

  await notifyAllBusinessOwners({
    type: "offer",
    title: "Offer Updated",
    body: `${offer.heading} has been updated.`,
    link: "/business",
    senderName: "LaSan Mart",
    relatedEntityId: String(offer.id),
    relatedEntityType: "offer",
    metadata: { source: "system", action: "updated", heading: offer.heading },
  });

  return offer;
};

export const toggleOfferStatus = async (id: number): Promise<OfferRecord> => {
  const result = await pool.query<OfferRow>(
    `UPDATE offers
     SET is_active = NOT is_active,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id],
  );
  if (!result.rows[0]) throw new ApiError(404, "Offer not found");
  const offer = toOffer(result.rows[0]);

  if (offer.isActive) {
    await notifyAllBusinessOwners({
      type: "offer",
      title: "New Offer",
      body: `${offer.heading} is now live on the home page.`,
      link: "/business",
      senderName: "LaSan Mart",
      relatedEntityId: String(offer.id),
      relatedEntityType: "offer",
      metadata: { source: "system", action: "created", heading: offer.heading },
    });
  }

  return offer;
};

export const deleteOffer = async (id: number): Promise<void> => {
  const result = await pool.query(`DELETE FROM offers WHERE id = $1`, [id]);
  if (result.rowCount === 0) throw new ApiError(404, "Offer not found");
};
