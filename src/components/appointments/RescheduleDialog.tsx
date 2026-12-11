"use client";

import { useState, useEffect, useMemo } from "react";
import { DateTime } from "luxon";
import { getProviderSlots } from "@/lib/api/slots";
import { rescheduleAppointment } from "@/lib/api/appointments";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, Clock, RefreshCw } from "lucide-react";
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

  const quickDays = useMemo(() => {
    const today = DateTime.now().setZone(localTz).startOf("day");
    return Array.from({ length: 7 }, (_, i) => today.plus({ days: i + 1 }));
  }, [localTz]);

  const [selectedDate, setSelectedDate] = useState<string>(
    quickDays[0]?.toFormat("yyyy-MM-dd") || DateTime.now().plus({ days: 1 }).toFormat("yyyy-MM-dd"),
  );
  const [slots, setSlots] = useState<Array<{ start: string; end: string }>>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !appointment) return;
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
      toast.error(error.response?.data?.message || "No se pudo reagendar el turno");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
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

            <div className="space-y-2">
              <Label>Próximos días</Label>
              <div className="grid grid-cols-7 gap-1.5">
                {quickDays.map((d) => {
                  const key = d.toFormat("yyyy-MM-dd");
                  const isSelected = selectedDate === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedDate(key)}
                      className={`flex flex-col items-center rounded-md border p-2 text-xs transition-colors ${
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground font-semibold"
                          : "hover:bg-muted"
                      }`}
                    >
                      <span className="uppercase text-[10px] opacity-80">
                        {d.setLocale("es").toFormat("ccc").slice(0, 3)}
                      </span>
                      <span className="text-sm font-bold">{d.toFormat("dd")}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-1 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  value={selectedDate}
                  min={DateTime.now().toFormat("yyyy-MM-dd")}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="max-w-[200px] h-8 text-xs"
                />
                <span className="text-xs text-muted-foreground ml-auto">
                  Zona: {localTz}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" />
                Horarios disponibles
              </Label>

              {loadingSlots ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  Buscando horarios libres...
                </div>
              ) : slots.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground rounded-md border border-dashed">
                  No hay horarios disponibles para esta fecha. Probá con otro día hábil.
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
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
