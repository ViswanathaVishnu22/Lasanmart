import { formatCartDate } from "../data/bundlePlansData";
import { api } from "../lib/apiClient";
import { getUserProfile } from "./profileService";
import { type CartItem, readCachedCart, writeCachedCart } from "./cartStorage";
import { fetchCartItems } from "./bundleCartService";

/** Silent — notifies admin when a business owner opens a service category. */
export const recordCategoryView = (categoryName: string): void => {
  void api.recordMarketingCategoryView({ categoryName }).catch(() => {
    // Silent failure — admin notification is internal only
  });
};

/** Silent — notifies admin when a business owner opens a sub-service. */
export const recordServiceViewInterest = (categoryName: string, serviceName: string): void => {
  void api.recordMarketingServiceView({ categoryName, serviceName }).catch(() => {
    // Silent failure — admin notification is internal only
  });
};

export const submitServiceEnquiry = async (input: {
  categoryId: number;
  serviceIndex: number;
  categoryName: string;
  serviceName: string;
  planName: string;
}): Promise<boolean> => {
  try {
    await api.recordMarketingEnquiry(input);
    return true;
  } catch {
    return false;
  }
};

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

export const addServiceToCart = async (
  uid: string,
  input: {
    categoryId: number;
    serviceIndex: number;
    categoryName: string;
    serviceName: string;
    planName: string;
  },
): Promise<{ items: CartItem[]; synced: boolean }> => {
  try {
    await api.addToCart({
      categoryId: input.categoryId,
      serviceIndex: input.serviceIndex,
      categoryName: input.categoryName,
      serviceName: input.serviceName,
      packageName: input.planName,
    });
    const items = await fetchCartItems(uid);
    return { items, synced: true };
  } catch {
    const existing = readCachedCart(uid);
    const businessName = await resolveBusinessName(uid);
    const newItem: CartItem = {
      id: `local-${Date.now()}`,
      categoryName: input.categoryName,
      packageName: `${input.serviceName} - ${input.planName}`,
      providerName: businessName,
      categoryId: input.categoryId,
      serviceIndex: input.serviceIndex,
      serviceName: input.serviceName,
      planName: input.planName,
      dateAdded: formatCartDate(new Date()),
    };
    const items = [newItem, ...existing];
    writeCachedCart(uid, items);
    return { items, synced: false };
  }
};
