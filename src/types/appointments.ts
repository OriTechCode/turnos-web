export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED"
  | "COMPLETED"
  | "NO_SHOW";

export type AppointmentModality = "PRESENTIAL" | "VIRTUAL";

export type MyAppointment = {
  id: string;
  providerId: string;
  serviceId: string;
  notes?: string | null;
  cancellationReason?: string | null;

  provider?: {
    id: string;
    displayName: string;
    timeZone?: string;
    specialty?: {
      id: string;
      name: string;
    } | null;
  };
  service?: {
    id: string;
    name: string;
    durationMinutes: number;
    price?: number | null;
    allowVirtual?: boolean;
  };
  modality?: AppointmentModality;
  meetingRoomUrl?: string | null;
  meetingHostUrl?: string | null;
  clinicalRecord?: {
    id: string;
    diagnosis?: string | null;
    completedAt?: string | null;
  } | null;

  startAt: string; // UTC Z
  endAt: string;   // UTC Z
  createdAt: string;

  status: AppointmentStatus;

  // “vista” en tz solicitada
  start: string;   // ISO con offset
  end: string;     // ISO con offset
  timeZone: string;
};
