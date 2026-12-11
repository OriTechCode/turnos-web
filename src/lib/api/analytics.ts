import { api } from "./apiClient";

export interface AdminSummary {
  total?: number;
  totalAppointments: number;
  totalProviders: number;
  totalClients: number;
  totalRevenue?: number;
  byStatus: {
    CONFIRMED: number;
    COMPLETED: number;
    CANCELLED: number;
    NO_SHOW: number;
  };
  cancellationReasons?: Array<{ reason: string; count: number }>;
  cancellationRate?: number;
  noShowRate?: number;
}

export interface ProviderSummary {
  totalAppointments: number;
  byStatus: {
    CONFIRMED: number;
    COMPLETED: number;
    CANCELLED: number;
    NO_SHOW: number;
  };
}

export async function getAdminSummary(params?: {
  from?: string;
  to?: string;
}): Promise<AdminSummary> {
  const { data } = await api.get<AdminSummary>("/analytics/admin/summary", {
    params,
  });
  return data;
}

export async function getProviderSummary(): Promise<ProviderSummary> {
  const { data } = await api.get<ProviderSummary>("/analytics/provider/me/summary");
  return data;
}

export async function downloadAppointmentsExport(params: {
  format: "csv" | "xlsx";
  from?: string;
  to?: string;
  status?: string;
  providerId?: string;
  tz?: string;
}) {
  const response = await api.get("/analytics/export", {
    params,
    responseType: "blob",
  });

  const disposition = response.headers["content-disposition"] as string | undefined;
  let filename = `turnos_turnosalud.${params.format}`;
  if (disposition) {
    const match = disposition.match(/filename="?([^"]+)"?/i);
    if (match?.[1]) filename = match[1];
  }

  const blob = new Blob([response.data], {
    type:
      params.format === "csv"
        ? "text/csv;charset=utf-8;"
        : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
