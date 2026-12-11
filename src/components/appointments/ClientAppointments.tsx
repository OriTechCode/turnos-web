"use client";

import { useState, useEffect, useMemo } from "react";
import { listMyAppointments, cancelAppointment } from "@/lib/api/appointments";
import type { MyAppointment } from "@/types/appointments";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CancelAppointmentDialog } from "@/components/appointments/CancelAppointmentDialog";
import { RescheduleDialog } from "@/components/appointments/RescheduleDialog";
import { ClinicalReportPrintDialog } from "@/components/appointments/ClinicalReportPrintDialog";
import { VideoConsultationDialog } from "@/components/appointments/VideoConsultationDialog";
import { toast } from "sonner";
import { DateTime } from "luxon";
import {
  Calendar,
  Clock,
  User,
  FileText,
  RefreshCw,
  XCircle,
  AlertCircle,
  Video,
  Building2,
} from "lucide-react";

type TabKey = "upcoming" | "history";

export function ClientAppointments() {
  const [appointments, setAppointments] = useState<MyAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>("upcoming");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [cancelTarget, setCancelTarget] = useState<MyAppointment | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<MyAppointment | null>(null);
  const [reportAppointmentId, setReportAppointmentId] = useState<string | null>(null);
  const [videoTarget, setVideoTarget] = useState<MyAppointment | null>(null);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const data = await listMyAppointments(
        DateTime.local().zoneName || "America/Argentina/Mendoza",
      );
      setAppointments(data);
    } catch {
      toast.error("Error al cargar los turnos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const { upcomingList, historyList } = useMemo(() => {
    const now = DateTime.now();
    const upcoming: MyAppointment[] = [];
    const history: MyAppointment[] = [];

    for (const appt of appointments) {
      const isUpcomingStatus =
        appt.status === "CONFIRMED" || appt.status === "PENDING";
      const isFuture = DateTime.fromISO(appt.end) >= now.minus({ hours: 1 });
      if (isUpcomingStatus && isFuture) {
        upcoming.push(appt);
      } else {
        history.push(appt);
      }
    }

    upcoming.sort(
      (a, b) =>
        DateTime.fromISO(a.start).toMillis() - DateTime.fromISO(b.start).toMillis(),
    );
    history.sort(
      (a, b) =>
        DateTime.fromISO(b.start).toMillis() - DateTime.fromISO(a.start).toMillis(),
    );

    return { upcomingList: upcoming, historyList: history };
  }, [appointments]);

  const visibleList = useMemo(() => {
    const base = activeTab === "upcoming" ? upcomingList : historyList;
    if (activeTab === "upcoming" || statusFilter === "ALL") return base;
    return base.filter((a) => a.status === statusFilter);
  }, [activeTab, upcomingList, historyList, statusFilter]);

  const handleConfirmCancel = async (payload: {
    reasonCode: string;
    reason?: string;
  }) => {
    if (!cancelTarget) return;
    try {
      await cancelAppointment(cancelTarget.id, payload);
      toast.success("Turno cancelado exitosamente");
      fetchAppointments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Error al cancelar el turno");
      throw error;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "CONFIRMED":
        return <Badge className="bg-green-600 hover:bg-green-700 text-white">Confirmado</Badge>;
      case "CANCELLED":
        return <Badge variant="destructive">Cancelado</Badge>;
      case "COMPLETED":
        return <Badge variant="secondary">Completado</Badge>;
      case "NO_SHOW":
        return (
          <Badge variant="outline" className="text-orange-500 border-orange-500">
            Ausente
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (loading) {
    return <div className="text-center py-10 text-muted-foreground">Cargando tus turnos...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Tabs Próximos / Historial */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-3">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={activeTab === "upcoming" ? "default" : "outline"}
            onClick={() => {
              setActiveTab("upcoming");
              setStatusFilter("ALL");
            }}
          >
            Próximos ({upcomingList.length})
          </Button>
          <Button
            size="sm"
            variant={activeTab === "history" ? "default" : "outline"}
            onClick={() => setActiveTab("history")}
          >
            Historial ({historyList.length})
          </Button>
        </div>

        {activeTab === "history" && (
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: "ALL", label: "Todos" },
              { key: "COMPLETED", label: "Completados" },
              { key: "CANCELLED", label: "Cancelados" },
              { key: "NO_SHOW", label: "Ausentes" },
            ].map((f) => (
              <Button
                key={f.key}
                size="sm"
                variant={statusFilter === f.key ? "secondary" : "ghost"}
                className="h-7 text-xs"
                onClick={() => setStatusFilter(f.key)}
              >
                {f.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {visibleList.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Calendar className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">
              {activeTab === "upcoming"
                ? "No tenés turnos próximos"
                : "No hay turnos en esta vista"}
            </h3>
            <p className="text-muted-foreground mb-6">
              {activeTab === "upcoming"
                ? "Podés reservar una nueva consulta en pocos pasos."
                : "Probá cambiando el filtro de estado o reservando un turno."}
            </p>
            {activeTab === "upcoming" && (
              <Button asChild>
                <a href="/client/booking">Reservar un turno</a>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {visibleList.map((appt) => {
            const dtStart = DateTime.fromISO(appt.start).setLocale("es");

            return (
              <Card
                key={appt.id}
                className="overflow-hidden transition-all hover:shadow-md border-l-4"
                style={{
                  borderLeftColor:
                    appt.status === "CONFIRMED"
                      ? "var(--primary)"
                      : appt.status === "COMPLETED"
                        ? "#16a34a"
                        : appt.status === "CANCELLED"
                          ? "#ef4444"
                          : "var(--border)",
                }}
              >
                <CardContent className="p-0">
                  <div className="flex flex-col sm:flex-row">
                    <div className="bg-muted/50 p-6 flex flex-col items-center justify-center sm:w-44 border-b sm:border-b-0 sm:border-r shrink-0">
                      <span className="text-xs font-semibold uppercase text-muted-foreground">
                        {dtStart.toFormat("MMM yyyy")}
                      </span>
                      <span className="text-4xl font-bold text-foreground my-0.5">
                        {dtStart.toFormat("dd")}
                      </span>
                      <span className="text-xs capitalize text-muted-foreground">
                        {dtStart.toFormat("cccc")}
                      </span>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Clock className="h-4 w-4 text-primary" />
                          <span className="font-semibold">{dtStart.toFormat("HH:mm")} hs</span>
                          <span className="text-muted-foreground">•</span>
                          {getStatusBadge(appt.status)}
                          {appt.modality === "VIRTUAL" ? (
                            <Badge className="bg-teal-600 hover:bg-teal-700 text-white gap-1">
                              <Video className="h-3 w-3" /> Teleconsulta
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="gap-1">
                              <Building2 className="h-3 w-3" /> Presencial
                            </Badge>
                          )}
                          {appt.service?.price ? (
                            <Badge variant="outline" className="ml-auto text-xs">
                              ${appt.service.price.toLocaleString("es-AR")}
                            </Badge>
                          ) : null}
                        </div>

                        <h3 className="text-xl font-semibold">
                          {appt.service?.name || "Consulta Médica"}
                        </h3>

                        <div className="flex flex-wrap items-center gap-2 text-muted-foreground text-sm">
                          <span className="flex items-center gap-1 font-medium text-foreground">
                            <User className="h-4 w-4 text-primary" />{" "}
                            {appt.provider?.displayName || "Profesional de la salud"}
                          </span>
                          {appt.provider?.specialty?.name && (
                            <Badge variant="secondary" className="text-xs font-normal">
                              {appt.provider.specialty.name}
                            </Badge>
                          )}
                        </div>

                        {appt.cancellationReason && (
                          <div className="flex items-start gap-2 rounded-md bg-destructive/10 text-destructive px-3 py-2 text-xs mt-2">
                            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span>
                              <strong>Motivo:</strong> {appt.cancellationReason}
                            </span>
                          </div>
                        )}

                        {appt.clinicalRecord?.diagnosis && (
                          <div className="flex items-start gap-2 rounded-md bg-primary/5 border border-primary/20 px-3 py-2 text-xs mt-2">
                            <FileText className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                            <span>
                              <strong>Diagnóstico:</strong> {appt.clinicalRecord.diagnosis}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap justify-end gap-2 pt-3 border-t">
                        {appt.status === "CONFIRMED" && appt.modality === "VIRTUAL" && (
                          <Button
                            size="sm"
                            className="gap-1.5 bg-teal-600 hover:bg-teal-700 text-white"
                            onClick={() => setVideoTarget(appt)}
                          >
                            <Video className="h-3.5 w-3.5" />
                            Ingresar a Teleconsulta
                          </Button>
                        )}
                        {appt.status === "CONFIRMED" && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1.5"
                              onClick={() => setRescheduleTarget(appt)}
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              Reagendar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1.5 text-destructive hover:text-destructive border-destructive/40"
                              onClick={() => setCancelTarget(appt)}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancelar Turno
                            </Button>
                          </>
                        )}

                        {appt.clinicalRecord && (
                          <Button
                            variant="default"
                            size="sm"
                            className="gap-1.5"
                            onClick={() => setReportAppointmentId(appt.id)}
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Ver Informe / PDF
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CancelAppointmentDialog
        open={!!cancelTarget}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        mode="CLIENT_CANCEL"
        appointmentSummary={
          cancelTarget
            ? {
                title: cancelTarget.service?.name || "Consulta Médica",
                subtitle: cancelTarget.provider?.displayName,
                startIso: cancelTarget.start,
                price: cancelTarget.service?.price,
              }
            : undefined
        }
        onConfirm={handleConfirmCancel}
      />

      <RescheduleDialog
        open={!!rescheduleTarget}
        onOpenChange={(open) => !open && setRescheduleTarget(null)}
        appointment={
          rescheduleTarget
            ? {
                id: rescheduleTarget.id,
                providerId: rescheduleTarget.providerId,
                serviceId: rescheduleTarget.serviceId,
                serviceName: rescheduleTarget.service?.name,
                providerName: rescheduleTarget.provider?.displayName,
                currentStartIso: rescheduleTarget.start,
              }
            : null
        }
        onSuccess={fetchAppointments}
      />

      <ClinicalReportPrintDialog
        open={!!reportAppointmentId}
        onOpenChange={(open) => !open && setReportAppointmentId(null)}
        appointmentId={reportAppointmentId}
      />

      <VideoConsultationDialog
        open={!!videoTarget}
        onOpenChange={(open) => !open && setVideoTarget(null)}
        appointmentId={videoTarget?.id ?? null}
        title={`Teleconsulta — ${videoTarget?.service?.name || "Consulta"}`}
        subtitle={videoTarget?.provider?.displayName}
      />
    </div>
  );
}
