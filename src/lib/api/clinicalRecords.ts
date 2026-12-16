import { api } from "./apiClient";

export interface VitalSigns {
  bloodPressure?: string;
  heartRate?: string;
  temperature?: string;
  oxygenSaturation?: string;
  weight?: string;
}

export interface PrescriptionItem {
  medication: string;
  dose?: string;
  frequency?: string;
  duration?: string;
}

export interface ClinicalRecord {
  id: string;
  appointmentId: string;
  reason?: string | null;
  anamnesis?: string | null;
  physicalExam?: string | null;
  diagnosis?: string | null;
  treatment?: string | null;
  indications?: string | null;
  privateNotes?: string | null;
  vitalSigns?: VitalSigns | null;
  prescriptions?: PrescriptionItem[] | null;
  completedAt?: string | null;
  editedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ClinicalRecordResponse {
  appointment: {
    id: string;
    startAt: string;
    endAt: string;
    status: string;
    modality?: "PRESENTIAL" | "VIRTUAL";
    meetingRoomUrl?: string | null;
    meetingHostUrl?: string | null;
    notes?: string | null;
    cancellationReason?: string | null;
    provider: {
      id: string;
      displayName: string;
      timeZone: string;
      licenseNumber?: string | null;
      signatureUrl?: string | null;
      specialty?: { id: string; name: string } | null;
    };
    client: {
      id: string;
      email: string;
      clientProfile?: {
        firstName: string;
        lastName: string;
        phone?: string | null;
        document?: string | null;
        birthDate?: string | null;
      } | null;
    };
    service: {
      id: string;
      name: string;
      durationMinutes: number;
      price?: number | null;
    };
  };
  clinicalRecord: ClinicalRecord | null;
  canEdit: boolean;
  editWindowEndsAt: string | null;
  providerReadiness?: {
    hasLicense: boolean;
    hasSignature: boolean;
    isReady: boolean;
  };
}

export interface PatientHistoryEntry {
  appointmentId: string;
  startAt: string;
  endAt: string;
  status: string;
  provider: {
    id: string;
    displayName: string;
    specialty?: { id: string; name: string } | null;
  };
  service: {
    id: string;
    name: string;
    durationMinutes: number;
  };
  clinicalRecord: ClinicalRecord | null;
}

export async function getClinicalRecordByAppointment(
  appointmentId: string,
): Promise<ClinicalRecordResponse> {
  const { data } = await api.get<ClinicalRecordResponse>(
    `/clinical-records/appointment/${appointmentId}`,
  );
  return data;
}

export async function upsertClinicalRecord(
  appointmentId: string,
  payload: {
    reason?: string;
    anamnesis?: string;
    physicalExam?: string;
    diagnosis?: string;
    treatment?: string;
    indications?: string;
    privateNotes?: string;
    vitalSigns?: VitalSigns;
    prescriptions?: PrescriptionItem[];
    finalize?: boolean;
  },
) {
  const { data } = await api.put(
    `/clinical-records/appointment/${appointmentId}`,
    payload,
  );
  return data;
}

export async function getPatientClinicalHistory(
  patientId: string,
): Promise<PatientHistoryEntry[]> {
  const { data } = await api.get<PatientHistoryEntry[]>(
    `/clinical-records/patient/${patientId}`,
  );
  return data;
}
