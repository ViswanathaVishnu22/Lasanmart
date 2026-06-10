export interface CartItem {
  id: string;
  categoryName: string;
  packageName: string;
  providerName: string;
  bundleId?: number;
  categoryId?: number;
  serviceIndex?: number;
  serviceName?: string;
  planName?: string;
  dateAdded: string;
}

const storageKey = (uid: string) => `lasanmart_cart_${uid}`;

export const readCachedCart = (uid: string): CartItem[] => {
  try {
    const raw = localStorage.getItem(storageKey(uid));
    if (!raw) return [];
    return JSON.parse(raw) as CartItem[];
  } catch {
    return [];
  }
};

export const writeCachedCart = (uid: string, items: CartItem[]): void => {
  try {
    localStorage.setItem(storageKey(uid), JSON.stringify(items));
  } catch {
    // ignore
  }
};
