"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { listProviderAppointments, updateAppointmentStatus } from "@/lib/api/providers";
import { downloadAppointmentsExport } from "@/lib/api/analytics";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CancelAppointmentDialog } from "@/components/appointments/CancelAppointmentDialog";
import { RescheduleDialog } from "@/components/appointments/RescheduleDialog";
import { ClinicalReportPrintDialog } from "@/components/appointments/ClinicalReportPrintDialog";
import { toast } from "sonner";
import { DateTime } from "luxon";
import {
  Stethoscope,
  Copy,
  RefreshCw,
  FileText,
  Download,
  User,
  Clock,
  AlertCircle,
  CheckCircle2,
  UserX,
  XCircle,
  Video,
  Building2,
} from "lucide-react";

function getPatientDisplayName(appt: any) {
  const prof = appt?.client?.clientProfile;
  if (prof?.firstName || prof?.lastName) {
    return `${prof.firstName ?? ""} ${prof.lastName ?? ""}`.trim();
  }
  return appt?.client?.email || `Paciente ${appt?.clientId?.slice(0, 6) ?? ""}`;
}

export function ProviderAgenda() {
  const router = useRouter();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [providerId, setProviderId] = useState<string>("");
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
  const [cancelMode, setCancelMode] = useState<"PROVIDER_CANCEL" | "PROVIDER_NO_SHOW" | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<any | null>(null);
  const [reportAppointmentId, setReportAppointmentId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const localTz = useMemo(() => DateTime.local().zoneName || "America/Argentina/Mendoza", []);

  const fetchAppointments = async () => {
    try {
      const data = await listProviderAppointments(undefined, localTz);
      setAppointments(data.appointments || []);
      if (data.providerId) setProviderId(data.providerId);
    } catch {
      toast.error("Error al cargar la agenda");
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const events = useMemo(() => {
    return appointments.map((appt) => {
      let color = "#4f46e5"; // CONFIRMED
      if (appt.status === "CANCELLED") color = "#ef4444";
      else if (appt.status === "COMPLETED") color = "#16a34a";
      else if (appt.status === "NO_SHOW") color = "#f97316";

      const patientName = getPatientDisplayName(appt);
      const serviceName = appt.service?.name || "Consulta";

      return {
        id: appt.id,
        title: `${patientName} — ${serviceName}`,
        start: appt.start,
        end: appt.end,
        backgroundColor: color,
        borderColor: color,
        extendedProps: { ...appt },
      };
    });
  }, [appointments]);

  const upcomingCards = useMemo(() => {
    const now = DateTime.now().minus({ hours: 2 });
    return [...appointments]
      .filter((a) => DateTime.fromISO(a.end) >= now && a.status !== "CANCELLED")
      .sort(
        (a, b) =>
          DateTime.fromISO(a.start).toMillis() - DateTime.fromISO(b.start).toMillis(),
      )
      .slice(0, 6);
  }, [appointments]);

  const handleCopy = (value: string, label: string) => {
    navigator.clipboard.writeText(value);
    toast.success(`${label} copiado al portapapeles`);
  };

  const handleQuickComplete = async () => {
    if (!selectedEvent) return;
    try {
      await updateAppointmentStatus(selectedEvent.id, "COMPLETED");
      toast.success("Turno marcado como completado");
      setSelectedEvent(null);
      fetchAppointments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Error al actualizar estado");
    }
  };

  const handleStructuredStatus = async (payload: {
    reasonCode: string;
    reason?: string;
  }) => {
    if (!selectedEvent || !cancelMode) return;
    const status = cancelMode === "PROVIDER_NO_SHOW" ? "NO_SHOW" : "CANCELLED";
    try {
      await updateAppointmentStatus(selectedEvent.id, status, {
        reasonCode: payload.reasonCode,
        cancellationReason: payload.reason,
      });
      toast.success(
        status === "NO_SHOW"
          ? "Inasistencia registrada correctamente"
          : "Turno cancelado correctamente",
      );
      setSelectedEvent(null);
      setCancelMode(null);
      fetchAppointments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Error al actualizar estado");
      throw error;
    }
  };

  const handleExport = async (format: "csv" | "xlsx") => {
    setExporting(true);
    try {
      await downloadAppointmentsExport({ format, tz: localTz });
      toast.success(`Agenda exportada en ${format.toUpperCase()}`);
    } catch {
      toast.error("Error al exportar la agenda");
    } finally {
      setExporting(false);
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "CONFIRMED":
        return <Badge className="bg-primary text-primary-foreground">Confirmado</Badge>;
      case "COMPLETED":
        return <Badge className="bg-green-600 text-white">Atendido</Badge>;
      case "CANCELLED":
        return <Badge variant="destructive">Cancelado</Badge>;
      case "NO_SHOW":
        return <Badge variant="outline" className="text-orange-500 border-orange-500">Ausente</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" /> Confirmado
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-green-600" /> Atendido
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> Ausente
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Cancelado
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={exporting}
            onClick={() => handleExport("csv")}
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={exporting}
            onClick={() => handleExport("xlsx")}
          >
            <Download className="h-3.5 w-3.5" />
            Exportar Excel
          </Button>
        </div>
      </div>

      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* Calendario Principal */}
        <Card className="xl:col-span-8 min-w-0 overflow-hidden">
          <CardContent className="p-3 sm:p-6 overflow-x-auto">
            <FullCalendar
              plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
              initialView={
                typeof window !== "undefined" && window.innerWidth < 640
                  ? "timeGridDay"
                  : "timeGridWeek"
              }
              headerToolbar={{
                left: "prev,next today",
                center: "title",
                right: "dayGridMonth,timeGridWeek,timeGridDay",
              }}
              buttonText={{
                today: "Hoy",
                month: "Mes",
                week: "Semana",
                day: "Día",
              }}
              events={events}
              eventClick={(info) => setSelectedEvent(info.event.extendedProps)}
              height="auto"
              slotMinTime="08:00:00"
              slotMaxTime="20:00:00"
              locale="es"
              allDaySlot={false}
            />
          </CardContent>
        </Card>

        {/* Tarjetas de Próximas Atenciones (inspirado en Escritorio Médico) */}
        <Card className="xl:col-span-4">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-lg">Próximas Atenciones</CardTitle>
            <CardDescription>
              Acceso rápido a la ficha clínica de cada paciente.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            {upcomingCards.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                No tenés consultas próximas agendadas.
              </p>
            ) : (
              upcomingCards.map((appt) => {
                const dt = DateTime.fromISO(appt.start).setLocale("es");
                const patientName = getPatientDisplayName(appt);
                const dni = appt.client?.clientProfile?.document;

                return (
                  <div
                    key={appt.id}
                    className="rounded-lg border p-3.5 space-y-2.5 hover:border-primary/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm">{patientName}</p>
                        <p className="text-xs text-muted-foreground">
                          {appt.service?.name || "Consulta"}
                        </p>
                      </div>
                      {statusBadge(appt.status)}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        {dt.toFormat("dd/MM HH:mm")} hs
                      </span>
                      {appt.modality === "VIRTUAL" ? (
                        <Badge className="bg-teal-600 text-white text-[10px] py-0 gap-1">
                          <Video className="h-2.5 w-2.5" /> Teleconsulta
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] py-0 gap-1">
                          <Building2 className="h-2.5 w-2.5" /> Presencial
                        </Badge>
                      )}
                      {dni && (
                        <button
                          type="button"
                          onClick={() => handleCopy(dni, "DNI")}
                          className="inline-flex items-center gap-1 hover:text-foreground"
                          title="Copiar DNI"
                        >
                          DNI: {dni} <Copy className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        size="sm"
                        className="flex-1 gap-1.5 h-8 text-xs"
                        onClick={() => router.push(`/provider/attention/${appt.id}`)}
                      >
                        <Stethoscope className="h-3.5 w-3.5" />
                        {appt.clinicalRecord ? "Ver / Editar Ficha" : "Atender"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        onClick={() => setSelectedEvent(appt)}
                      >
                        Gestionar
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal Detalle de Turno */}
      <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-2 pr-6">
              <span>Detalle del Turno</span>
              {selectedEvent && statusBadge(selectedEvent.status)}
            </DialogTitle>
          </DialogHeader>

          {selectedEvent && (
            <div className="space-y-4 text-sm">
              <div className="grid sm:grid-cols-2 gap-3 rounded-lg border bg-muted/40 p-3.5">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase text-muted-foreground flex items-center gap-1">
                    <User className="h-3.5 w-3.5" /> Paciente
                  </p>
                  <p className="font-semibold text-base">
                    {getPatientDisplayName(selectedEvent)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedEvent.client?.email}
                  </p>
                  {selectedEvent.client?.clientProfile?.document && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(selectedEvent.client.clientProfile.document, "DNI")
                      }
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      DNI: {selectedEvent.client.clientProfile.document}
                      <Copy className="h-3 w-3" />
                    </button>
                  )}
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    Servicio y Horario
                  </p>
                  <p className="font-semibold">
                    {selectedEvent.service?.name || "Consulta Médica"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {DateTime.fromISO(selectedEvent.start)
                      .setLocale("es")
                      .toFormat("cccc dd/MM/yyyy")}
                  </p>
                  <p className="text-xs font-medium text-foreground">
                    {DateTime.fromISO(selectedEvent.start).toFormat("HH:mm")} –{" "}
                    {DateTime.fromISO(selectedEvent.end).toFormat("HH:mm")} hs
                  </p>
                  <div className="pt-1">
                    {selectedEvent.modality === "VIRTUAL" ? (
                      <Badge className="bg-teal-600 text-white text-xs gap-1">
                        <Video className="h-3 w-3" /> Teleconsulta (Whereby)
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs gap-1">
                        <Building2 className="h-3 w-3" /> Presencial
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              {selectedEvent.notes && (
                <div className="rounded-md border p-3 text-xs">
                  <p className="font-semibold text-muted-foreground mb-1">Notas del turno</p>
                  <p>{selectedEvent.notes}</p>
                </div>
              )}

              {selectedEvent.cancellationReason && (
                <div className="flex items-start gap-2 rounded-md bg-destructive/10 text-destructive p-3 text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Motivo registrado:</strong> {selectedEvent.cancellationReason}
                  </span>
                </div>
              )}

              {/* Acción principal: Escritorio de Ficha Clínica */}
              {selectedEvent.status !== "CANCELLED" && selectedEvent.status !== "NO_SHOW" && (
                <Button
                  className="w-full gap-2"
                  onClick={() => router.push(`/provider/attention/${selectedEvent.id}`)}
                >
                  <Stethoscope className="h-4 w-4" />
                  {selectedEvent.clinicalRecord
                    ? "Abrir / Editar Ficha Clínica"
                    : "Atender Paciente (Abrir Ficha Clínica)"}
                </Button>
              )}

              {selectedEvent.clinicalRecord && (
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => setReportAppointmentId(selectedEvent.id)}
                >
                  <FileText className="h-4 w-4" />
                  Ver / Descargar Informe PDF
                </Button>
              )}

              {selectedEvent.status === "CONFIRMED" && (
                <div className="flex flex-wrap gap-2 pt-3 border-t">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() => {
                      setRescheduleTarget({
                        id: selectedEvent.id,
                        providerId: providerId || selectedEvent.providerId,
                        serviceId: selectedEvent.serviceId,
                        serviceName: selectedEvent.service?.name,
                        providerName: getPatientDisplayName(selectedEvent),
                        currentStartIso: selectedEvent.start,
                      });
                      setSelectedEvent(null);
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reagendar
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 text-green-600 border-green-600/40"
                    onClick={handleQuickComplete}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Completar
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 text-orange-500 border-orange-500/40"
                    onClick={() => setCancelMode("PROVIDER_NO_SHOW")}
                  >
                    <UserX className="h-3.5 w-3.5" />
                    Ausente
                  </Button>

                  <Button
                    size="sm"
                    variant="destructive"
                    className="gap-1.5 ml-auto"
                    onClick={() => setCancelMode("PROVIDER_CANCEL")}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancelar
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <CancelAppointmentDialog
        open={!!cancelMode && !!selectedEvent}
        onOpenChange={(open) => !open && setCancelMode(null)}
        mode={cancelMode ?? "PROVIDER_CANCEL"}
        appointmentSummary={
          selectedEvent
            ? {
                title: `${getPatientDisplayName(selectedEvent)} — ${selectedEvent.service?.name || "Consulta"}`,
                startIso: selectedEvent.start,
                price: selectedEvent.service?.price,
              }
            : undefined
        }
        onConfirm={handleStructuredStatus}
      />

      <RescheduleDialog
        open={!!rescheduleTarget}
        onOpenChange={(open) => !open && setRescheduleTarget(null)}
        appointment={rescheduleTarget}
        onSuccess={fetchAppointments}
      />

      <ClinicalReportPrintDialog
        open={!!reportAppointmentId}
        onOpenChange={(open) => !open && setReportAppointmentId(null)}
        appointmentId={reportAppointmentId}
      />
    </div>
  );
}
