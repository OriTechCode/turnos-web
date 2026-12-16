import { api } from "@/lib/api/apiClient";
import type { SlotsResponse } from "@/types/slots";

export interface AvailableDayItem {
  date: string; // YYYY-MM-DD
  availableSlots: number;
}

export interface AvailableDaysResponse {
  providerId: string;
  providerTimeZone: string;
  serviceId: string;
  workingDays: number[]; // 0=Dom..6=Sab
  availableDays: AvailableDayItem[];
}

export async function getProviderSlots(params: {
  providerId: string;
  serviceId: string;
  date: string;
  tz?: string;
}) {
  const { providerId, ...query } = params;

  const { data } = await api.get<SlotsResponse>(
    `/providers/${providerId}/slots`,
    { params: query },
  );

  return data;
}

export async function getProviderAvailableDays(params: {
  providerId: string;
  serviceId: string;
  from?: string;
  days?: number;
}) {
  const { providerId, ...query } = params;

  const { data } = await api.get<AvailableDaysResponse>(
    `/providers/${providerId}/available-days`,
    { params: query },
  );

  return data;
}