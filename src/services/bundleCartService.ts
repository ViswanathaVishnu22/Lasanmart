import { POPULAR_BUNDLE_PLANS, formatCartDate } from "../data/bundlePlansData";
import { api } from "../lib/apiClient";
import { getUserProfile } from "./profileService";
import { type CartItem, readCachedCart, writeCachedCart } from "./cartStorage";
import { submitServiceEnquiry } from "./marketingService";

const resolveBusinessName = async (uid: string): Promise<string> => {
  try {
    const profile = await getUserProfile(uid);
    if (profile?.businessName?.trim()) return profile.businessName.trim();
    if (profile?.fullName?.trim()) return profile.fullName.trim();
  } catch {
    // ignore
  }
  return "My Business";
};

/** Fire-and-forget — business owner is not notified. */
export const recordBundleCatalogView = (): void => {
  void api.recordBundleCatalogView().catch(() => {
    // Silent failure — admin notification is internal only
  });
};

export const recordBundleViewInterest = (bundleId: number, planName: string): void => {
  void api.recordBundleView({ bundleId, planName }).catch(() => {
    // Silent failure — admin notification is internal only
  });
};

export const submitBundleEnquiry = async (
  bundleId: number,
  planName: string,
): Promise<boolean> => {
  try {
    await api.recordBundleEnquiry({ bundleId, planName });
    return true;
  } catch {
    return false;
  }
};

export const fetchCartItems = async (uid: string): Promise<CartItem[]> => {
  try {
    const { items } = await api.getCart();
    const normalized = items.map((item) => ({
      id: item.id,
      categoryName: item.categoryName,
      packageName: item.packageName,
      providerName: item.providerName,
      bundleId: item.bundleId,
      categoryId: item.categoryId,
      serviceIndex: item.serviceIndex,
      serviceName: item.serviceName,
      planName: item.bundleId != null ? item.packageName : undefined,
      dateAdded:
        typeof item.dateAdded === "string"
          ? formatCartDate(new Date(item.dateAdded))
          : formatCartDate(new Date()),
    }));
    writeCachedCart(uid, normalized);
    return normalized;
  } catch {
    return readCachedCart(uid);
  }
};

export const addBundleToCart = async (
  uid: string,
  bundleId: number,
  packageName: string,
): Promise<{ items: CartItem[]; synced: boolean }> => {
  try {
    await api.addToCart({
      bundleId,
      packageName,
      categoryName: POPULAR_BUNDLE_PLANS,
    });
    const items = await fetchCartItems(uid);
    return { items, synced: true };
  } catch {
    const existing = readCachedCart(uid);
    const businessName = await resolveBusinessName(uid);
    const newItem: CartItem = {
      id: `local-${Date.now()}`,
      categoryName: POPULAR_BUNDLE_PLANS,
      packageName,
      providerName: businessName,
      bundleId,
      planName: packageName,
      dateAdded: formatCartDate(new Date()),
    };
    const items = [newItem, ...existing];
    writeCachedCart(uid, items);
    return { items, synced: false };
  }
};

const parseServicePackageName = (packageName: string): { serviceName: string; planName: string } => {
  const separatorIndex = packageName.lastIndexOf(" - ");
  if (separatorIndex > 0) {
    return {
      serviceName: packageName.slice(0, separatorIndex),
      planName: packageName.slice(separatorIndex + 3),
    };
  }
  return { serviceName: packageName, planName: packageName };
};

const enquireLocalCartItem = async (item: CartItem): Promise<boolean> => {
  if (item.bundleId != null) {
    return submitBundleEnquiry(item.bundleId, item.planName ?? item.packageName);
  }

  const parsed = parseServicePackageName(item.packageName);
  const serviceName = item.serviceName ?? parsed.serviceName;
  const planName = item.planName ?? parsed.planName;

  if (item.categoryId == null || item.serviceIndex == null) {
    return false;
  }

  return submitServiceEnquiry({
    categoryId: item.categoryId,
    serviceIndex: item.serviceIndex,
    categoryName: item.categoryName,
    serviceName,
    planName,
  });
};

/** Enquire selected cart items (services, bundles, or mixed). Removes successful items. */
export const enquireSelectedCartItems = async (
  uid: string,
  items: CartItem[],
): Promise<{ sent: number; failed: number }> => {
  if (items.length === 0) return { sent: 0, failed: 0 };

  const serverItems = items.filter((item) => !item.id.startsWith("local-"));
  const localItems = items.filter((item) => item.id.startsWith("local-"));

  let sent = 0;
  let failed = 0;

  if (serverItems.length > 0) {
    try {
      const { sent: serverSent, failed: serverFailedIds } = await api.enquireCart(
        serverItems.map((item) => item.id),
      );
      sent += serverSent;
      failed += serverFailedIds.length;
    } catch {
      failed += serverItems.length;
    }
  }

  for (const item of localItems) {
    const ok = await enquireLocalCartItem(item);
    if (ok) {
      const remaining = readCachedCart(uid).filter((cached) => cached.id !== item.id);
      writeCachedCart(uid, remaining);
      sent += 1;
    } else {
      failed += 1;
    }
  }

  return { sent, failed };
};

export const removeCartItemById = async (uid: string, itemId: string): Promise<CartItem[]> => {
  if (!itemId.startsWith("local-")) {
    try {
      await api.removeFromCart(itemId);
      return fetchCartItems(uid);
    } catch {
      // fall through to local removal
    }
  }
  const items = readCachedCart(uid).filter((item) => item.id !== itemId);
  writeCachedCart(uid, items);
  return items;
};
