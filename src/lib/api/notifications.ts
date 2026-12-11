import { api } from "./apiClient";

export interface NotificationItem {
  id: string;
  appointmentId?: string | null;
  recipientEmail: string;
  type:
    | "APPOINTMENT_CREATED"
    | "APPOINTMENT_CANCELLED"
    | "APPOINTMENT_RESCHEDULED"
    | "APPOINTMENT_REMINDER"
    | "APPOINTMENT_COMPLETED";
  subject: string;
  sentAt: string;
  success: boolean;
  errorMessage?: string | null;
}

export async function listMyNotifications(): Promise<NotificationItem[]> {
  const { data } = await api.get<NotificationItem[]>("/notifications/me");
  return data;
}
