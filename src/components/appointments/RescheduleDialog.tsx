"use client";

import { useState, useEffect, useMemo } from "react";
import { DateTime } from "luxon";
import {
  getProviderSlots,
  getProviderAvailableDays,
  type AvailableDayItem,
} from "@/lib/api/slots";
import { rescheduleAppointment } from "@/lib/api/appointments";
import { getApiErrorMessage } from "@/lib/api/apiClient";
import { AvailableDateCalendar } from "@/components/booking/AvailableDateCalendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Clock, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface RescheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: {
    id: string;
    providerId: string;
    serviceId: string;
    serviceName?: string;
    providerName?: string;
    currentStartIso?: string;
  } | null;
  onSuccess: () => void;
}

export function RescheduleDialog({
  open,
  onOpenChange,
  appointment,
  onSuccess,
}: RescheduleDialogProps) {
  const localTz = useMemo(() => DateTime.local().zoneName || "America/Argentina/Mendoza", []);

  const [selectedDate, setSelectedDate] = useState<string>("");
  const [availableDays, setAvailableDays] = useState<AvailableDayItem[]>([]);
  const [workingDays, setWorkingDays] = useState<number[]>([]);
  const [loadingDays, setLoadingDays] = useState(false);

  const [slots, setSlots] = useState<Array<{ start: string; end: string }>>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !appointment) return;
    let cancelled = false;

    async function loadDays() {
      if (!appointment) return;
      setLoadingDays(true);
      setAvailableDays([]);
      setWorkingDays([]);
      setSlots([]);
      setSelectedSlot("");
      try {
        const res = await getProviderAvailableDays({
          providerId: appointment.providerId,
          serviceId: appointment.serviceId,
          days: 60,
        });
        if (cancelled) return;
        setAvailableDays(res.availableDays || []);
        setWorkingDays(res.workingDays || []);
        if (res.availableDays?.length > 0) {
          setSelectedDate(res.availableDays[0].date);
        } else {
          setSelectedDate("");
        }
      } catch {
        if (!cancelled) {
          setSelectedDate("");
          toast.error("No se pudo consultar la agenda disponible");
        }
      } finally {
        if (!cancelled) setLoadingDays(false);
      }
    }

    loadDays();
    return () => {
      cancelled = true;
    };
  }, [open, appointment]);

  useEffect(() => {
    if (!open || !appointment || !selectedDate) return;
    setSelectedSlot("");
    let cancelled = false;

    async function loadSlots() {
      if (!appointment) return;
      setLoadingSlots(true);
      try {
        const res = await getProviderSlots({
          providerId: appointment.providerId,
          serviceId: appointment.serviceId,
          date: selectedDate,
          tz: localTz,
        });
        if (!cancelled) {
          setSlots(res.slots || []);
        }
      } catch {
        if (!cancelled) {
          setSlots([]);
          toast.error("No se pudieron cargar los horarios disponibles");
        }
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    }

    loadSlots();
    return () => {
      cancelled = true;
    };
  }, [open, appointment, selectedDate, localTz]);

  const handleConfirm = async () => {
    if (!appointment || !selectedSlot) return;
    setSubmitting(true);
    try {
      await rescheduleAppointment(appointment.id, {
        startAtLocal: selectedSlot,
        tz: localTz,
      });
      toast.success("Turno reagendado correctamente");
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      toast.error(getApiErrorMessage(error, "No se pudo reagendar el turno"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-primary" />
            Reagendar Turno
          </DialogTitle>
          <DialogDescription>
            Elegí una nueva fecha y horario disponible. El horario anterior se liberará automáticamente.
          </DialogDescription>
        </DialogHeader>

        {appointment && (
          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/40 p-3 text-sm space-y-1">
              <p className="font-semibold">{appointment.serviceName || "Consulta Médica"}</p>
              {appointment.providerName && (
                <p className="text-muted-foreground">{appointment.providerName}</p>
              )}
              {appointment.currentStartIso && (
                <p className="text-xs text-muted-foreground">
                  Horario actual:{" "}
                  <span className="font-medium text-foreground">
                    {DateTime.fromISO(appointment.currentStartIso)
                      .setLocale("es")
                      .toFormat("dd/MM/yyyy 'a las' HH:mm")}
                  </span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-6 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label>Elegí una fecha disponible</Label>
                </div>
                <AvailableDateCalendar
                  availableDays={availableDays}
                  workingDays={workingDays}
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  loading={loadingDays}
                  compact
                />
              </div>

              <div className="md:col-span-6 space-y-2 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <Label className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-primary" />
                    Horarios disponibles
                  </Label>
                  <span className="text-[11px] text-muted-foreground">{localTz}</span>
                </div>

                {loadingDays || loadingSlots ? (
                  <div className="py-8 text-center text-sm text-muted-foreground rounded-md border border-dashed">
                    Buscando horarios libres...
                  </div>
                ) : availableDays.length === 0 ? (
                  <div className="py-8 text-center text-sm text-muted-foreground rounded-md border border-dashed">
                    No hay horarios disponibles en los próximos 60 días para este profesional.
                  </div>
                ) : slots.length === 0 ? (
                  <div className="py-8 text-center text-sm text-muted-foreground rounded-md border border-dashed">
                    No hay horarios disponibles para esta fecha. Elegí otro día resaltado en el calendario.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
                    {slots.map((slot) => {
                      const dt = DateTime.fromISO(slot.start);
                      const isPicked = selectedSlot === slot.start;
                      return (
                        <Button
                          key={slot.start}
                          type="button"
                          size="sm"
                          variant={isPicked ? "default" : "outline"}
                          onClick={() => setSelectedSlot(slot.start)}
                        >
                          {dt.toFormat("HH:mm")}
                        </Button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {selectedSlot && (
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm">
                <span className="text-muted-foreground">Nuevo horario seleccionado: </span>
                <strong className="text-primary">
                  {DateTime.fromISO(selectedSlot)
                    .setLocale("es")
                    .toFormat("cccc dd/MM/yyyy 'a las' HH:mm")}
                </strong>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={!selectedSlot || submitting}>
            {submitting ? "Reagendando..." : "Confirmar nuevo horario"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
