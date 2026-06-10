import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { getBusinessOwnerContext, getStaffUserIds } from "./platform.service.js";
import { notifyStaff, notifyUser } from "./notification.service.js";
import { recordServiceEnquiry } from "./marketing.service.js";

export const POPULAR_BUNDLE_PLANS = "Popular Bundle Plans";

export interface CartItemRecord {
  id: string;
  businessOwnerId: string;
  categoryName: string;
  packageName: string;
  providerName: string;
  bundleId?: number;
  categoryId?: number;
  serviceIndex?: number;
  serviceName?: string;
  dateAdded: Date;
}

interface CartRow {
  id: string;
  business_owner_id: string;
  category_name: string;
  package_name: string;
  provider_name: string;
  bundle_id: number | null;
  category_id: number | null;
  service_index: number | null;
  service_name: string | null;
  date_added: Date;
}

const parseServicePackageName = (
  packageName: string,
): { serviceName: string; planName: string } => {
  const separatorIndex = packageName.lastIndexOf(" - ");
  if (separatorIndex > 0) {
    return {
      serviceName: packageName.slice(0, separatorIndex),
      planName: packageName.slice(separatorIndex + 3),
    };
  }
  return { serviceName: packageName, planName: packageName };
};

const toCartItem = (row: CartRow): CartItemRecord => ({
  id: row.id,
  businessOwnerId: row.business_owner_id,
  categoryName: row.category_name,
  packageName: row.package_name,
  providerName: row.provider_name,
  bundleId: row.bundle_id ?? undefined,
  categoryId: row.category_id ?? undefined,
  serviceIndex: row.service_index ?? undefined,
  serviceName: row.service_name ?? undefined,
  dateAdded: row.date_added,
});

export type AddCartItemInput =
  | {
      type: "bundle";
      bundleId: number;
      packageName: string;
      categoryName: string;
    }
  | {
      type: "service";
      categoryId: number;
      serviceIndex: number;
      categoryName: string;
      serviceName: string;
      packageName: string;
    };

const recordCartUpdateLead = async (
  businessOwnerId: string,
  input: {
    serviceId: string;
    itemLabel: string;
    categoryLabel: string;
    leadServiceName: string;
    leadCategoryName: string;
    leadPackageName: string;
  },
): Promise<void> => {
  const ctx = await getBusinessOwnerContext(businessOwnerId);
  const staffIds = await getStaffUserIds();
  const providerId = staffIds[0] ?? businessOwnerId;
  const body = `Cart updated: ${ctx.contactName} from ${ctx.companyName} added ${input.itemLabel} from ${input.categoryLabel} service`;

  await pool.query(
    `INSERT INTO leads (
      business_owner_id, provider_id, service_id, client_name, contact_name, company_name,
      service_name, category_name, package_name, location, platform_lead, status, notes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE, 'new', $11)`,
    [
      businessOwnerId,
      providerId,
      input.serviceId,
      ctx.contactName,
      ctx.contactName,
      ctx.companyName,
      input.leadServiceName,
      input.leadCategoryName,
      input.leadPackageName,
      ctx.location,
      body,
    ],
  );

  await notifyStaff({
    type: "cart_enquiry",
    title: `${ctx.contactName} from ${ctx.companyName}`,
    body,
    link: "/provider/leads",
    senderName: ctx.contactName,
    senderId: businessOwnerId,
    relatedEntityType: "cart",
    metadata: { source: "client", companyName: ctx.companyName },
  });
};

export const addCartItem = async (
  businessOwnerId: string,
  input: AddCartItemInput,
): Promise<CartItemRecord> => {
  const ctx = await getBusinessOwnerContext(businessOwnerId);

  const cartRow =
    input.type === "bundle"
      ? {
          categoryName: input.categoryName,
          packageName: input.packageName,
          bundleId: input.bundleId,
          serviceId: `bundle-${input.bundleId}`,
          itemLabel: input.packageName,
          categoryLabel: input.categoryName,
          leadServiceName: `${input.packageName} (${input.categoryName})`,
          leadCategoryName: input.categoryName,
          leadPackageName: input.packageName,
        }
      : {
          categoryName: input.categoryName,
          packageName: `${input.serviceName} - ${input.packageName}`,
          bundleId: null,
          serviceId: `service-${input.categoryId}-${input.serviceIndex}`,
          itemLabel: input.serviceName,
          categoryLabel: input.categoryName,
          leadServiceName: `${input.serviceName} - ${input.packageName}`,
          leadCategoryName: input.categoryName,
          leadPackageName: input.packageName,
        };

  const result = await pool.query<CartRow>(
    `INSERT INTO cart_items (
      business_owner_id, category_name, package_name, provider_name, bundle_id,
      category_id, service_index, service_name, date_added
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
    RETURNING *`,
    [
      businessOwnerId,
      cartRow.categoryName,
      cartRow.packageName,
      ctx.companyName,
      cartRow.bundleId,
      input.type === "service" ? input.categoryId : null,
      input.type === "service" ? input.serviceIndex : null,
      input.type === "service" ? input.serviceName : null,
    ],
  );

  await recordCartUpdateLead(businessOwnerId, {
    serviceId: cartRow.serviceId,
    itemLabel: cartRow.itemLabel,
    categoryLabel: cartRow.categoryLabel,
    leadServiceName: cartRow.leadServiceName,
    leadCategoryName: cartRow.leadCategoryName,
    leadPackageName: cartRow.leadPackageName,
  });

  return toCartItem(result.rows[0]);
};

export const listCartItems = async (businessOwnerId: string): Promise<CartItemRecord[]> => {
  const result = await pool.query<CartRow>(
    `SELECT * FROM cart_items WHERE business_owner_id = $1 ORDER BY date_added DESC`,
    [businessOwnerId],
  );
  return result.rows.map(toCartItem);
};

export const removeCartItem = async (businessOwnerId: string, itemId: string): Promise<void> => {
  const result = await pool.query(
    `DELETE FROM cart_items WHERE id = $1 AND business_owner_id = $2`,
    [itemId, businessOwnerId],
  );
  if (result.rowCount === 0) throw new ApiError(404, "Cart item not found");
};

const getCartItemById = async (
  businessOwnerId: string,
  itemId: string,
): Promise<CartRow | null> => {
  const result = await pool.query<CartRow>(
    `SELECT * FROM cart_items WHERE id = $1 AND business_owner_id = $2 LIMIT 1`,
    [itemId, businessOwnerId],
  );
  return result.rows[0] ?? null;
};

const resolveLegacyServiceCartItem = async (
  item: CartRow,
): Promise<{
  categoryId: number;
  serviceIndex: number;
  categoryName: string;
  serviceName: string;
  planName: string;
} | null> => {
  const parsed = parseServicePackageName(item.package_name);
  const serviceName = item.service_name ?? parsed.serviceName;
  const planName = parsed.planName;

  if (item.category_id != null && item.service_index != null) {
    return {
      categoryId: item.category_id,
      serviceIndex: item.service_index,
      categoryName: item.category_name,
      serviceName,
      planName,
    };
  }

  const categoryResult = await pool.query<{ id: number }>(
    `SELECT id FROM service_categories WHERE name = $1 LIMIT 1`,
    [item.category_name],
  );
  const categoryId = categoryResult.rows[0]?.id;
  if (!categoryId) return null;

  const servicesResult = await pool.query<{ name: string }>(
    `SELECT name FROM catalog_services
     WHERE category_id = $1 AND is_active = TRUE
     ORDER BY sort_order ASC, id ASC`,
    [categoryId],
  );
  const serviceIndex = servicesResult.rows.findIndex((row) => row.name === serviceName);
  if (serviceIndex < 0) return null;

  return {
    categoryId,
    serviceIndex,
    categoryName: item.category_name,
    serviceName,
    planName,
  };
};

export const enquireCartItem = async (
  businessOwnerId: string,
  itemId: string,
): Promise<void> => {
  const item = await getCartItemById(businessOwnerId, itemId);
  if (!item) throw new ApiError(404, "Cart item not found");

  if (item.bundle_id != null) {
    await recordBundleEnquiry(businessOwnerId, item.bundle_id, item.package_name);
    return;
  }

  const resolved = await resolveLegacyServiceCartItem(item);
  if (!resolved) {
    throw new ApiError(400, "Could not resolve service details for this cart item");
  }

  await recordServiceEnquiry(businessOwnerId, resolved);
};

export const enquireCartItems = async (
  businessOwnerId: string,
  itemIds: string[],
): Promise<{ sent: number; failed: string[] }> => {
  const uniqueIds = [...new Set(itemIds.filter((id) => id.trim()))];
  let sent = 0;
  const failed: string[] = [];

  for (const itemId of uniqueIds) {
    try {
      await enquireCartItem(businessOwnerId, itemId);
      await removeCartItem(businessOwnerId, itemId);
      sent += 1;
    } catch {
      failed.push(itemId);
    }
  }

  return { sent, failed };
};

export const recordBundleViewInterest = async (
  businessOwnerId: string,
  bundleId: number,
  planName: string,
): Promise<void> => {
  const ctx = await getBusinessOwnerContext(businessOwnerId);
  const body = `${ctx.contactName} from ${ctx.companyName} is looking for ${planName} from ${POPULAR_BUNDLE_PLANS}`;

  await notifyStaff({
    type: "bundle_interest",
    title: `${ctx.contactName} from ${ctx.companyName}`,
    body,
    link: "/provider/notifications",
    senderName: ctx.contactName,
    senderId: businessOwnerId,
    relatedEntityId: String(bundleId),
    relatedEntityType: "bundle",
    metadata: { source: "client", companyName: ctx.companyName, planName },
  });
};

export const recordBundleCatalogView = async (businessOwnerId: string): Promise<void> => {
  const ctx = await getBusinessOwnerContext(businessOwnerId);
  const body = `${ctx.contactName} from ${ctx.companyName} is looking for ${POPULAR_BUNDLE_PLANS}`;

  await notifyStaff({
    type: "bundle_interest",
    title: `${ctx.contactName} from ${ctx.companyName}`,
    body,
    link: "/provider/notifications",
    senderName: ctx.contactName,
    senderId: businessOwnerId,
    relatedEntityType: "bundle_catalog",
    metadata: { source: "client", companyName: ctx.companyName },
  });
};

export const recordBundleEnquiry = async (
  businessOwnerId: string,
  bundleId: number,
  planName: string,
): Promise<void> => {
  const ctx = await getBusinessOwnerContext(businessOwnerId);
  const staffIds = await getStaffUserIds();
  const providerId = staffIds[0] ?? businessOwnerId;
  const body = `${ctx.contactName} from ${ctx.companyName} raised an enquiry for ${planName} from ${POPULAR_BUNDLE_PLANS}`;

  await pool.query(
    `INSERT INTO leads (
      business_owner_id, provider_id, service_id, client_name, contact_name, company_name,
      service_name, category_name, package_name, location, platform_lead, status, notes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE, 'new', $11)`,
    [
      businessOwnerId,
      providerId,
      `bundle-${bundleId}`,
      ctx.contactName,
      ctx.contactName,
      ctx.companyName,
      `${planName} (${POPULAR_BUNDLE_PLANS})`,
      POPULAR_BUNDLE_PLANS,
      planName,
      ctx.location,
      body,
    ],
  );

  await notifyStaff({
    type: "bundle_interest",
    title: `New Bundle Interest`,
    body,
    link: "/provider/leads",
    senderName: ctx.contactName,
    senderId: businessOwnerId,
    relatedEntityId: String(bundleId),
    relatedEntityType: "bundle",
    metadata: { source: "client", companyName: ctx.companyName, planName },
  });

  await notifyUser(businessOwnerId, {
    type: "enquiry",
    title: "Enquiry Sent Successfully",
    body: `Your enquiry for ${planName} from ${POPULAR_BUNDLE_PLANS} has been received.`,
    link: "/business/orders",
    senderName: "LaSan Mart",
    metadata: { source: "system", planName, bundleId },
  });
};
