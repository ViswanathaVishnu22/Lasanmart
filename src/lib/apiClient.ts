import { auth } from "../firebase/config";
import { DEV_BEARER_TOKEN, DEV_SKIP_AUTH, getDevRole, getDevUid } from "../config/devAuth";
import { getAccessToken } from "../services/tokenStorage";
import { refreshAppSession } from "../services/sessionService";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

import { ApiError } from "./ApiError";

export { ApiError };

let refreshPromise: Promise<boolean> | null = null;

const resolveAuthToken = async (): Promise<string | null> => {
  const access = getAccessToken();
  if (access) return access;

  if (auth.currentUser) {
    return auth.currentUser.getIdToken();
  }
  return null;
};

const tryRefreshOnce = async (): Promise<boolean> => {
  if (refreshPromise) return refreshPromise;
  refreshPromise = refreshAppSession().then((s) => Boolean(s)).finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
};

/** Attach access token (or Firebase token during OTP) and call the Node.js API. */
export const apiFetch = async <T>(
  path: string,
  options: RequestInit = {},
  retried = false,
): Promise<T> => {
  const headers = new Headers(options.headers);

  if (DEV_SKIP_AUTH) {
    const role = getDevRole();
    headers.set("Authorization", `Bearer ${DEV_BEARER_TOKEN}`);
    headers.set("X-Dev-Uid", getDevUid(role));
    headers.set("X-Dev-Role", role);
  } else {
    const token = await resolveAuthToken();
    if (!token) {
      throw new ApiError(401, "Not signed in");
    }
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      0,
      "Cannot reach the API server. Open a second terminal and run: npm run dev:server",
    );
  }

  const data: unknown = await response.json().catch(() => ({}));

  if (response.status === 401 && !retried && !DEV_SKIP_AUTH && !path.startsWith("/auth/")) {
    const refreshed = await tryRefreshOnce();
    if (refreshed) {
      return apiFetch<T>(path, options, true);
    }
  }

  if (!response.ok) {
    let message =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : response.statusText;

    if (
      response.status >= 500 &&
      (message === "Internal Server Error" || message === "Internal server error")
    ) {
      message =
        "API server error. Ensure PostgreSQL is running (npm run setup:db) and the backend is started (npm run dev:server).";
    }

    throw new ApiError(response.status, message);
  }

  return data as T;
};

export interface PreferredLocation {
  label: string;
  city: string;
  state: string;
  latitude?: number;
  longitude?: number;
  source: "gps" | "manual";
  updatedAt: string;
}

export interface SaveLocationBody {
  label: string;
  city: string;
  state: string;
  latitude?: number;
  longitude?: number;
  source: "gps" | "manual";
}

/** Convenience helpers — use these from screens instead of calling Firestore directly. */
export const api = {
  getMe: () => apiFetch<{ user: unknown }>("/users/me"),

  getLocation: () =>
    apiFetch<{ location: PreferredLocation | null }>("/users/me/location"),

  saveLocation: (body: SaveLocationBody) =>
    apiFetch<{ location: PreferredLocation }>("/users/me/location", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  getLeads: () => apiFetch<{ leads: ApiLead[] }>("/leads"),

  updateLeadStatus: (leadId: string, status: string) =>
    apiFetch<{ lead: ApiLead }>(`/leads/${leadId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  convertLead: (leadId: string) =>
    apiFetch<{ lead: ApiLead; projectId: string }>(`/leads/${leadId}/convert`, {
      method: "POST",
      body: JSON.stringify({}),
    }),

  getProjects: () => apiFetch<{ projects: ApiProject[] }>("/projects"),

  getProject: (projectId: string) =>
    apiFetch<{ project: ApiProject }>(`/projects/${projectId}`),

  updateProject: (
    projectId: string,
    body: {
      status?: string;
      description?: string;
      allottedName?: string;
      allottedPhone?: string;
    },
  ) =>
    apiFetch<{ project: ApiProject }>(`/projects/${projectId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  saveProjectDescription: (projectId: string, description: string) =>
    apiFetch<{ project: ApiProject }>(`/projects/${projectId}/description`, {
      method: "PATCH",
      body: JSON.stringify({ description }),
    }),

  createLead: (body: Record<string, unknown>) =>
    apiFetch<{ lead: unknown }>("/leads", { method: "POST", body: JSON.stringify(body) }),

  getBookings: () => apiFetch<{ bookings: ApiBooking[] }>("/bookings"),

  getOrders: () => apiFetch<{ orders: ApiBusinessOrder[] }>("/orders"),

  getReviewContext: (projectId: string) =>
    apiFetch<{ context: ApiReviewContext }>(`/orders/review/${projectId}`),

  getReviews: (params: { serviceId?: string; bundleId?: number; packageName?: string }) => {
    const search = new URLSearchParams();
    if (params.serviceId) search.set("serviceId", params.serviceId);
    if (params.bundleId !== undefined) search.set("bundleId", String(params.bundleId));
    if (params.packageName) search.set("packageName", params.packageName);
    return apiFetch<{ reviews: ApiServiceReview[] }>(`/reviews?${search.toString()}`);
  },

  submitReview: (body: { projectId: string; rating: number; comment: string }) =>
    apiFetch<{ review: ApiServiceReview }>("/reviews", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  createBooking: (body: Record<string, unknown>) =>
    apiFetch<{ booking: unknown }>("/bookings", { method: "POST", body: JSON.stringify(body) }),

  /** Silent — notifies admin when business owner views bundle details. */
  /** Silent — notifies admin when business owner opens the bundle plans list. */
  recordBundleCatalogView: () =>
    apiFetch<void>("/bundles/view-catalog", { method: "POST", body: JSON.stringify({}) }),

  recordBundleView: (body: { bundleId: number; planName: string }) =>
    apiFetch<void>("/bundles/view-interest", { method: "POST", body: JSON.stringify(body) }),

  recordBundleEnquiry: (body: { bundleId: number; planName: string }) =>
    apiFetch<{ ok: boolean }>("/bundles/enquire", { method: "POST", body: JSON.stringify(body) }),

  recordMarketingCategoryView: (body: { categoryName: string }) =>
    apiFetch<void>("/marketing/view-category", { method: "POST", body: JSON.stringify(body) }),

  recordMarketingServiceView: (body: { categoryName: string; serviceName: string }) =>
    apiFetch<void>("/marketing/view-service", { method: "POST", body: JSON.stringify(body) }),

  recordMarketingEnquiry: (body: {
    categoryId: number;
    serviceIndex: number;
    categoryName: string;
    serviceName: string;
    planName: string;
  }) => apiFetch<{ ok: boolean }>("/marketing/enquire", { method: "POST", body: JSON.stringify(body) }),

  getCart: () => apiFetch<{ items: ApiCartItem[] }>("/cart"),

  addToCart: (
    body:
      | { bundleId: number; packageName: string; categoryName?: string }
      | {
          categoryId: number;
          serviceIndex: number;
          categoryName: string;
          serviceName: string;
          packageName: string;
        },
  ) => apiFetch<{ item: ApiCartItem }>("/cart", { method: "POST", body: JSON.stringify(body) }),

  removeFromCart: (itemId: string) =>
    apiFetch<void>(`/cart/${itemId}`, { method: "DELETE" }),

  enquireCart: (itemIds: string[]) =>
    apiFetch<{ ok: boolean; sent: number; failed: string[] }>("/cart/enquire", {
      method: "POST",
      body: JSON.stringify({ itemIds }),
    }),

  getNotifications: () => apiFetch<{ notifications: ApiNotification[] }>("/notifications"),

  getNotification: (notificationId: string) =>
    apiFetch<{ notification: ApiNotification }>(`/notifications/${notificationId}`),

  getUnreadNotificationCount: () => apiFetch<{ count: number }>("/notifications/unread-count"),

  markNotificationRead: (notificationId: string) =>
    apiFetch<void>(`/notifications/${notificationId}/read`, { method: "PATCH" }),

  markAllNotificationsRead: () =>
    apiFetch<void>("/notifications/read-all", { method: "POST" }),

  getProviderDashboardStats: () =>
    apiFetch<{
      stats: { leadsGeneratedThisMonth: number; leadsConvertedThisMonth: number };
    }>("/dashboard/provider-stats"),

  getOffers: () => apiFetch<{ offers: ApiOffer[] }>("/offers"),

  createOffer: (body: {
    heading: string;
    description: string;
    buttonText: string;
    backgroundColor: string;
  }) =>
    apiFetch<{ offer: ApiOffer }>("/offers", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateOffer: (
    offerId: number,
    body: {
      heading: string;
      description: string;
      buttonText: string;
      backgroundColor: string;
    },
  ) =>
    apiFetch<{ offer: ApiOffer }>(`/offers/${offerId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  toggleOfferStatus: (offerId: number) =>
    apiFetch<{ offer: ApiOffer }>(`/offers/${offerId}/status`, {
      method: "PATCH",
      body: JSON.stringify({}),
    }),

  deleteOffer: (offerId: number) =>
    apiFetch<void>(`/offers/${offerId}`, { method: "DELETE" }),

  getAds: () => apiFetch<{ ads: ApiAd[] }>("/ads"),

  createAd: (body: { fileName: string; imageUrl: string; redirectUrl: string }) =>
    apiFetch<{ ad: ApiAd }>("/ads", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateAd: (
    adId: number,
    body: { fileName: string; imageUrl: string; redirectUrl: string },
  ) =>
    apiFetch<{ ad: ApiAd }>(`/ads/${adId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  toggleAdStatus: (adId: number) =>
    apiFetch<{ ad: ApiAd }>(`/ads/${adId}/status`, {
      method: "PATCH",
      body: JSON.stringify({}),
    }),

  deleteAd: (adId: number) => apiFetch<void>(`/ads/${adId}`, { method: "DELETE" }),

  getCatalogCategories: () => apiFetch<{ categories: ApiCatalogCategory[] }>("/catalog/categories"),

  getCatalogCategory: (categoryId: number) =>
    apiFetch<{ category: ApiCatalogCategory }>(`/catalog/categories/${categoryId}`),

  getCatalogServices: (categoryId: number) =>
    apiFetch<{ services: ApiCatalogService[] }>(`/catalog/categories/${categoryId}/services`),

  getAllCatalogServices: () => apiFetch<{ services: ApiCatalogService[] }>("/catalog/services"),

  getPopularCatalogServices: () =>
    apiFetch<{ services: ApiCatalogService[] }>("/catalog/services/popular"),

  getCatalogService: (serviceId: number) =>
    apiFetch<{ service: ApiCatalogService }>(`/catalog/services/${serviceId}`),

  createCatalogCategory: (body: { name: string; icon: string; color: string }) =>
    apiFetch<{ category: ApiCatalogCategory }>("/catalog/categories", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateCatalogCategory: (
    categoryId: number,
    body: { name: string; icon: string; color: string },
  ) =>
    apiFetch<{ category: ApiCatalogCategory }>(`/catalog/categories/${categoryId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  toggleCatalogCategoryStatus: (categoryId: number) =>
    apiFetch<{ category: ApiCatalogCategory }>(`/catalog/categories/${categoryId}/status`, {
      method: "PATCH",
      body: JSON.stringify({}),
    }),

  deleteCatalogCategory: (categoryId: number) =>
    apiFetch<void>(`/catalog/categories/${categoryId}`, { method: "DELETE" }),

  getCatalogBundlePlans: () => apiFetch<{ bundles: ApiBundlePlan[] }>("/catalog/bundle-plans"),

  getCatalogBundlePlan: (bundleId: number) =>
    apiFetch<{ bundle: ApiBundlePlan }>(`/catalog/bundle-plans/${bundleId}`),

  createCatalogBundlePlan: (body: {
    name: string;
    description: string;
    imageUrl: string;
    services: string[];
    isPopular?: boolean;
  }) =>
    apiFetch<{ bundle: ApiBundlePlan }>("/catalog/bundle-plans", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateCatalogBundlePlan: (
    bundleId: number,
    body: {
      name: string;
      description: string;
      imageUrl: string;
      services: string[];
      isPopular?: boolean;
    },
  ) =>
    apiFetch<{ bundle: ApiBundlePlan }>(`/catalog/bundle-plans/${bundleId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  toggleCatalogBundlePlanStatus: (bundleId: number) =>
    apiFetch<{ bundle: ApiBundlePlan }>(`/catalog/bundle-plans/${bundleId}/status`, {
      method: "PATCH",
      body: JSON.stringify({}),
    }),

  deleteCatalogBundlePlan: (bundleId: number) =>
    apiFetch<void>(`/catalog/bundle-plans/${bundleId}`, { method: "DELETE" }),

  createCatalogService: (body: {
    categoryId: number;
    name: string;
    description: string;
    imageUrl: string;
    packages: ApiServicePackage[];
    isPopular?: boolean;
  }) =>
    apiFetch<{ service: ApiCatalogService }>("/catalog/services", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateCatalogService: (
    serviceId: number,
    body: {
      categoryId: number;
      name: string;
      description: string;
      imageUrl: string;
      packages: ApiServicePackage[];
      isPopular?: boolean;
    },
  ) =>
    apiFetch<{ service: ApiCatalogService }>(`/catalog/services/${serviceId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  toggleCatalogServiceStatus: (serviceId: number) =>
    apiFetch<{ service: ApiCatalogService }>(`/catalog/services/${serviceId}/status`, {
      method: "PATCH",
      body: JSON.stringify({}),
    }),

  deleteCatalogService: (serviceId: number) =>
    apiFetch<void>(`/catalog/services/${serviceId}`, { method: "DELETE" }),
};

export interface ApiCartItem {
  id: string;
  businessOwnerId: string;
  categoryName: string;
  packageName: string;
  providerName: string;
  bundleId?: number;
  categoryId?: number;
  serviceIndex?: number;
  serviceName?: string;
  dateAdded: string;
}

export interface ApiNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  link?: string;
  senderName?: string;
  senderId?: string;
  relatedEntityId?: string;
  relatedEntityType?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt?: string;
}

export interface ApiLead {
  id: string;
  businessOwnerId: string;
  providerId: string;
  serviceId: string;
  clientName: string;
  contactName?: string;
  companyName?: string;
  serviceName: string;
  categoryName?: string;
  packageName?: string;
  location: string;
  platformLead?: boolean;
  status: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiProject {
  id: string;
  leadId?: string;
  bookingId?: string;
  businessOwnerId: string;
  providerId: string;
  companyName: string;
  serviceName: string;
  serviceId: string;
  packageName: string;
  status: string;
  description: string;
  allottedName: string;
  allottedPhone: string;
  bookedAt: string;
  startedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiServicePackage {
  name: string;
  price: string;
  features: string[];
  popular?: boolean;
}

export interface ApiCatalogCategory {
  id: number;
  name: string;
  icon: string;
  color: string;
  isActive: boolean;
  sortOrder: number;
  serviceCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiCatalogService {
  id: number;
  categoryId: number;
  name: string;
  description: string;
  imageUrl: string;
  packages: ApiServicePackage[];
  isActive: boolean;
  isPopular?: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiBundlePlan {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  services: string[];
  isPopular: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiAd {
  id: number;
  fileName: string;
  imageUrl: string;
  redirectUrl: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiOffer {
  id: number;
  heading: string;
  description: string;
  buttonText: string;
  backgroundColor: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiBooking {
  id: string;
  businessOwnerId: string;
  providerId: string;
  serviceId: string;
  serviceName: string;
  packageName: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export type ApiOrderStatus =
  | "in_enquiry"
  | "on_hold"
  | "pending"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface ApiBusinessOrder {
  id: string;
  leadId: string;
  projectId?: string;
  orderRef: string;
  serviceName: string;
  packageName: string;
  date: string;
  status: ApiOrderStatus;
  provider: string;
  canReview: boolean;
}

export interface ApiReviewContext {
  projectId: string;
  serviceName: string;
  packageName: string;
  status: string;
  alreadyReviewed: boolean;
  canSubmit: boolean;
}

export interface ApiServiceReview {
  id: string;
  businessOwnerId: string;
  projectId?: string;
  leadId?: string;
  serviceId: string;
  serviceName: string;
  categoryName?: string;
  packageName?: string;
  bundleId?: number;
  reviewerName: string;
  reviewerImage?: string;
  rating: number;
  comment: string;
  createdAt: string;
}
