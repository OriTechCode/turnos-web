import { api } from "./apiClient";

export interface ClientProfile {
  id?: string;
  userId?: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  birthDate?: string | null;
  document?: string | null;
  avatarUrl?: string | null;
}

export async function getMyClientProfile(): Promise<ClientProfile> {
  const { data } = await api.get<ClientProfile>("/clients/me/profile");
  return data;
}

export async function upsertMyClientProfile(payload: {
  firstName: string;
  lastName: string;
  phone?: string;
  birthDate?: string;
  document?: string;
}): Promise<ClientProfile> {
  const { data } = await api.post<ClientProfile>("/clients/me/profile", payload);
  return data;
}
