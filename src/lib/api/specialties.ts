import { api } from "./apiClient";

export interface Specialty {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  isActive: boolean;
}

export async function getSpecialties(includeInactive = false): Promise<Specialty[]> {
  const { data } = await api.get<Specialty[]>("/specialties", {
    params: { includeInactive },
  });
  return data;
}

export async function createSpecialty(payload: {
  name: string;
  slug: string;
  icon?: string;
}): Promise<Specialty> {
  const { data } = await api.post<Specialty>("/specialties", payload);
  return data;
}

export async function deleteSpecialty(id: string) {
  const { data } = await api.delete(`/specialties/${id}`);
  return data;
}
