import { apiFetch } from "../lib/apiClient";
import type { ClientDetail, ClientSummary } from "../types/team";

export const listClients = async (search?: string): Promise<ClientSummary[]> => {
  const query = search?.trim() ? `?q=${encodeURIComponent(search.trim())}` : "";
  const { clients } = await apiFetch<{ clients: ClientSummary[] }>(`/clients${query}`);
  return clients;
};

export const getClientDetail = async (uid: string): Promise<ClientDetail> => {
  const { client } = await apiFetch<{ client: ClientDetail }>(`/clients/${uid}`);
  return client;
};
