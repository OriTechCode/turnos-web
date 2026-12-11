import { api } from "@/lib/api/apiClient";
import type { AppointmentModality, MyAppointment } from "@/types/appointments";

export async function createAppointment(input: {
  providerId: string;
  serviceId: string;
  startAtLocal: string;
  tz?: string;
  modality?: AppointmentModality;
}) {
  const { data } = await api.post("/appointments", input);
  return data;
}

export async function listMyAppointments(tz: string) {
  const { data } = await api.get<MyAppointment[]>("/appointments/me", {
    params: { tz },
  });
  return data;
}

export async function getAppointmentById(id: string, tz?: string) {
  const { data } = await api.get(`/appointments/${id}`, {
    params: tz ? { tz } : undefined,
  });
  return data;
}

export async function cancelAppointment(
  id: string,
  payload?: { reasonCode?: string; reason?: string },
) {
  const { data } = await api.patch(`/appointments/${id}/cancel`, payload ?? {});
  return data;
}

export async function rescheduleAppointment(
  id: string,
  payload: { startAtLocal: string; tz?: string; notes?: string },
) {
  const { data } = await api.patch(`/appointments/${id}/reschedule`, payload);
  return data;
}

export async function ensureMeetingRoom(id: string): Promise<{
  configured: boolean;
  roomUrl: string | null;
  meetingRoomUrl?: string | null;
  meetingHostUrl?: string | null;
  message?: string;
}> {
  const { data } = await api.post(`/appointments/${id}/meeting`);
  return data;
}
