import { api } from "./apiClient";

export interface SpecialtyInfo {
  id: string;
  name: string;
  slug?: string;
  icon?: string;
}

export interface Provider {
  id: string;
  userId: string;
  displayName: string;
  specialtyId?: string;
  specialty?: string | SpecialtyInfo | any;
  timeZone: string;
  services?: Service[];
}

export interface Service {
  id: string;
  providerId: string;
  name: string;
  description?: string | null;
  durationMinutes: number;
  bufferMinutes: number;
  price?: number | null;
  allowVirtual?: boolean;
  isActive: boolean;
}

export async function getProviders(specialtyId?: string): Promise<Provider[]> {
  const { data } = await api.get<Provider[]>("/providers", {
    params: { specialtyId },
  });
  return data;
}

export async function getProviderServices(providerId: string): Promise<Service[]> {
  const { data } = await api.get<Service[]>(`/providers/${providerId}/services`);
  return data;
}

export async function listProviderAppointments(date?: string, tz?: string) {
  const params: any = {};
  if (date) params.date = date;
  if (tz) params.tz = tz;
  
  const { data } = await api.get("/providers/me/appointments", { params });
  return data;
}

export async function updateAppointmentStatus(
  id: string,
  status: string,
  extra?: { reasonCode?: string; cancellationReason?: string },
) {
  const { data } = await api.patch(`/providers/me/appointments/${id}/status`, {
    status,
    ...extra,
  });
  return data;
}

export async function getAvailabilityRules() {
  const { data } = await api.get("/providers/me/availability/rules");
  return data;
}

export async function addAvailabilityRule(rule: { dayOfWeek: number; startMinute: number; endMinute: number }) {
  const { data } = await api.post("/providers/me/availability/rules", rule);
  return data;
}

export async function deleteAvailabilityRule(id: string) {
  const { data } = await api.delete(`/providers/me/availability/rules/${id}`);
  return data;
}

export async function getAvailabilityExceptions() {
  const { data } = await api.get("/providers/me/availability/exceptions");
  return data;
}

export async function addAvailabilityException(exception: { startAtLocal: string; endAtLocal: string; reason?: string }) {
  const { data } = await api.post("/providers/me/availability/exceptions", exception);
  return data;
}

export async function deleteAvailabilityException(id: string) {
  const { data } = await api.delete(`/providers/me/availability/exceptions/${id}`);
  return data;
}

export async function createAdminProvider(payload: {
  email: string;
  password: string;
  displayName: string;
  specialtyId?: string;
  timeZone?: string;
}) {
  const { data } = await api.post("/users/providers", payload);
  return data;
}
