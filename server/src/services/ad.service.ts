import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { notifyAllBusinessOwners } from "./notification.service.js";

export interface AdRecord {
  id: number;
  fileName: string;
  imageUrl: string;
  redirectUrl: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

interface AdRow {
  id: number;
  file_name: string;
  image_url: string;
  redirect_url: string;
  is_active: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

const toAd = (row: AdRow): AdRecord => ({
  id: row.id,
  fileName: row.file_name,
  imageUrl: row.image_url,
  redirectUrl: row.redirect_url,
  isActive: row.is_active,
  sortOrder: row.sort_order,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const assertValidRedirectUrl = (url: string): string => {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    throw new ApiError(400, "redirectUrl must be a valid http or https URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ApiError(400, "redirectUrl must start with http:// or https://");
  }
  return parsed.href;
};

export const listAds = async (activeOnly = false): Promise<AdRecord[]> => {
  const result = await pool.query<AdRow>(
    activeOnly
      ? `SELECT * FROM ads WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC`
      : `SELECT * FROM ads ORDER BY sort_order ASC, id ASC`,
  );
  return result.rows.map(toAd);
};

export const createAd = async (input: {
  fileName: string;
  imageUrl: string;
  redirectUrl: string;
}): Promise<AdRecord> => {
  const redirectUrl = assertValidRedirectUrl(input.redirectUrl);
  if (!input.fileName.trim() || !input.imageUrl.trim()) {
    throw new ApiError(400, "fileName and imageUrl are required");
  }

  const sortResult = await pool.query<{ next_order: number }>(
    `SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM ads`,
  );
  const sortOrder = sortResult.rows[0]?.next_order ?? 1;

  const result = await pool.query<AdRow>(
    `INSERT INTO ads (file_name, image_url, redirect_url, sort_order)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [input.fileName.trim(), input.imageUrl.trim(), redirectUrl, sortOrder],
  );
  const ad = toAd(result.rows[0]);

  await notifyAllBusinessOwners({
    type: "ad",
    title: "New Promotion",
    body: "A new ad is live on the home page.",
    link: "/business",
    senderName: "LaSan Mart",
    relatedEntityId: String(ad.id),
    relatedEntityType: "ad",
    metadata: { source: "system", action: "created", fileName: ad.fileName },
  });

  return ad;
};

export const updateAd = async (
  id: number,
  input: {
    fileName: string;
    imageUrl: string;
    redirectUrl: string;
  },
): Promise<AdRecord> => {
  const redirectUrl = assertValidRedirectUrl(input.redirectUrl);
  if (!input.fileName.trim() || !input.imageUrl.trim()) {
    throw new ApiError(400, "fileName and imageUrl are required");
  }

  const result = await pool.query<AdRow>(
    `UPDATE ads
     SET file_name = $2,
         image_url = $3,
         redirect_url = $4,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id, input.fileName.trim(), input.imageUrl.trim(), redirectUrl],
  );
  if (!result.rows[0]) throw new ApiError(404, "Ad not found");
  const ad = toAd(result.rows[0]);

  await notifyAllBusinessOwners({
    type: "ad",
    title: "Promotion Updated",
    body: "An ad on the home page has been updated.",
    link: "/business",
    senderName: "LaSan Mart",
    relatedEntityId: String(ad.id),
    relatedEntityType: "ad",
    metadata: { source: "system", action: "updated", fileName: ad.fileName },
  });

  return ad;
};

export const toggleAdStatus = async (id: number): Promise<AdRecord> => {
  const result = await pool.query<AdRow>(
    `UPDATE ads
     SET is_active = NOT is_active,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id],
  );
  if (!result.rows[0]) throw new ApiError(404, "Ad not found");
  const ad = toAd(result.rows[0]);

  if (ad.isActive) {
    await notifyAllBusinessOwners({
      type: "ad",
      title: "New Promotion",
      body: "A new ad is live on the home page.",
      link: "/business",
      senderName: "LaSan Mart",
      relatedEntityId: String(ad.id),
      relatedEntityType: "ad",
      metadata: { source: "system", action: "created", fileName: ad.fileName },
    });
  }

  return ad;
};

export const deleteAd = async (id: number): Promise<void> => {
  const result = await pool.query(`DELETE FROM ads WHERE id = $1`, [id]);
  if (result.rowCount === 0) throw new ApiError(404, "Ad not found");
};
