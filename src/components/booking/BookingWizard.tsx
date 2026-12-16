"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getProviders, Provider, Service } from "@/lib/api/providers";
import {
  getProviderSlots,
  getProviderAvailableDays,
  type AvailableDayItem,
} from "@/lib/api/slots";
import { createAppointment } from "@/lib/api/appointments";
import { getApiErrorMessage } from "@/lib/api/apiClient";
import type { AppointmentModality } from "@/types/appointments";
import { AvailableDateCalendar } from "@/components/booking/AvailableDateCalendar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { DateTime } from "luxon";
import { Building2, Video, Clock, CalendarX } from "lucide-react";

export function BookingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [providers, setProviders] = useState<Provider[]>([]);

  // Selections
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedModality, setSelectedModality] =
    useState<AppointmentModality>("PRESENTIAL");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [availableDays, setAvailableDays] = useState<AvailableDayItem[]>([]);
  const [workingDays, setWorkingDays] = useState<number[]>([]);
  const [loadingDays, setLoadingDays] = useState(false);

  const [slots, setSlots] = useState<any[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<any | null>(null);

  const [loading, setLoading] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    getProviders().then(setProviders).catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedService && selectedService.allowVirtual === false) {
      setSelectedModality("PRESENTIAL");
    }
  }, [selectedService]);

  // Al entrar al Paso 3, consultamos los días con disponibilidad real (próximos 60 días)
  // y auto-seleccionamos el primer día libre para que el paciente nunca caiga en un día vacío.
  useEffect(() => {
    if (step !== 3 || !selectedProvider || !selectedService) return;
    let cancelled = false;

    async function loadCalendar() {
      setLoadingDays(true);
      setAvailableDays([]);
      setWorkingDays([]);
      setSlots([]);
      setSelectedSlot(null);
      try {
        const res = await getProviderAvailableDays({
          providerId: selectedProvider!.id,
          serviceId: selectedService!.id,
          days: 60,
        });
        if (cancelled) return;
        setAvailableDays(res.availableDays || []);
        setWorkingDays(res.workingDays || []);
        if (res.availableDays && res.availableDays.length > 0) {
          setSelectedDate(res.availableDays[0].date);
        } else {
          setSelectedDate("");
        }
      } catch {
        if (!cancelled) {
          toast.error("Error al consultar la agenda disponible");
          setSelectedDate("");
        }
      } finally {
        if (!cancelled) setLoadingDays(false);
      }
    }

    loadCalendar();
    return () => {
      cancelled = true;
    };
  }, [step, selectedProvider, selectedService]);

  useEffect(() => {
    if (step === 3 && selectedProvider && selectedService && selectedDate) {
      setSelectedSlot(null);
      loadSlots(selectedDate);
    } else if (!selectedDate) {
      setSlots([]);
    }
  }, [step, selectedDate, selectedProvider, selectedService]);

  const loadSlots = async (date: string) => {
    setLoadingSlots(true);
    try {
      const res = await getProviderSlots({
        providerId: selectedProvider!.id,
        serviceId: selectedService!.id,
        date,
        tz: DateTime.local().zoneName,
      });
      setSlots(res.slots || []);
    } catch {
      toast.error("Error al cargar horarios");
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleBook = async () => {
    if (!selectedProvider || !selectedService || !selectedSlot) return;
    setLoading(true);
    try {
      await createAppointment({
        providerId: selectedProvider.id,
        serviceId: selectedService.id,
        startAtLocal: selectedSlot.start,
        tz: DateTime.local().zoneName,
        modality:
          selectedService.allowVirtual === false
            ? "PRESENTIAL"
            : selectedModality,
      });
      toast.success(
        selectedModality === "VIRTUAL"
          ? "Teleconsulta reservada exitosamente"
          : "Turno presencial reservado exitosamente",
      );
      router.push("/client/appointments");
    } catch (err: any) {
      toast.error(getApiErrorMessage(err, "Error al reservar el turno"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ProgressBar */}
      <div className="flex items-center gap-2 mb-8">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex-1 flex items-center">
            <div
              className={`h-2 flex-1 rounded-full ${
                step >= s ? "bg-primary" : "bg-muted"
              }`}
            />
          </div>
        ))}
      </div>

      {step === 1 && (
        <Card>
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold mb-4">
              1. Seleccioná un Profesional
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {providers.map((p) => (
                <div
                  key={p.id}
                  onClick={() => {
                    setSelectedProvider(p);
                    setSelectedService(null);
                  }}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedProvider?.id === p.id
                      ? "border-primary bg-primary/5"
                      : "hover:border-primary/50"
                  }`}
                >
                  <div className="font-medium text-lg">{p.displayName}</div>
                  <div className="text-sm text-muted-foreground">
                    {typeof p.specialty === "object"
                      ? p.specialty?.name
                      : p.specialty}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <Button onClick={() => setStep(2)} disabled={!selectedProvider}>
                Siguiente
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold mb-4">
              2. Seleccioná un Servicio
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {selectedProvider?.services?.map((s) => (
                <div
                  key={s.id}
                  onClick={() => setSelectedService(s)}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedService?.id === s.id
                      ? "border-primary bg-primary/5"
                      : "hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium text-lg">{s.name}</div>
                    {s.price ? (
                      <span className="text-sm font-semibold text-primary">
                        ${s.price.toLocaleString("es-AR")}
                      </span>
                    ) : null}
                  </div>
                  <div className="text-sm text-muted-foreground flex flex-wrap items-center gap-2 mt-2">
                    <Badge variant="secondary">{s.durationMinutes} min</Badge>
                    {s.allowVirtual === false ? (
                      <Badge variant="outline" className="gap-1 text-xs">
                        <Building2 className="h-3 w-3" /> Solo Presencial
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="gap-1 text-xs border-teal-600/40 text-teal-700 dark:text-teal-400"
                      >
                        <Video className="h-3 w-3" /> Presencial o Teleconsulta
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
              {!selectedProvider?.services?.length && (
                <div className="text-muted-foreground">
                  Este profesional no tiene servicios configurados.
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                Atrás
              </Button>
              <Button onClick={() => setStep(3)} disabled={!selectedService}>
                Siguiente
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardContent className="p-6 space-y-6">
            <h2 className="text-xl font-semibold">
              3. Modalidad, Fecha y Horario
            </h2>

            {/* Selector de Modalidad Híbrida */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Modalidad de atención
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedModality("PRESENTIAL")}
                  className={`flex items-start gap-3 p-3.5 rounded-lg border text-left transition-colors ${
                    selectedModality === "PRESENTIAL"
                      ? "border-primary bg-primary/5"
                      : "hover:border-primary/40"
                  }`}
                >
                  <Building2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm">Presencial en Consultorio</p>
                    <p className="text-xs text-muted-foreground">
                      Atención física con el profesional en el consultorio.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={selectedService?.allowVirtual === false}
                  onClick={() => setSelectedModality("VIRTUAL")}
                  className={`flex items-start gap-3 p-3.5 rounded-lg border text-left transition-colors ${
                    selectedService?.allowVirtual === false
                      ? "opacity-50 cursor-not-allowed bg-muted/40"
                      : selectedModality === "VIRTUAL"
                        ? "border-teal-600 bg-teal-500/10"
                        : "hover:border-teal-600/50"
                  }`}
                >
                  <Video className="h-5 w-5 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm">
                      Teleconsulta (Videollamada)
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedService?.allowVirtual === false
                        ? "Este estudio/práctica requiere asistencia presencial."
                        : "Sala de video segura con Whereby directamente desde el navegador."}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
              <div className="lg:col-span-5 space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Elegí una fecha disponible
                </p>
                <AvailableDateCalendar
                  availableDays={availableDays}
                  workingDays={workingDays}
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  loading={loadingDays}
                />
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-primary" />
                    {selectedDate
                      ? (() => {
                          const label = DateTime.fromISO(selectedDate)
                            .setLocale("es")
                            .toFormat("cccc dd 'de' LLLL");
                          return `Horarios para el ${label}`;
                        })()
                      : "Horarios disponibles"}
                  </p>
                  {!loadingSlots && slots.length > 0 && (
                    <Badge variant="secondary" className="text-xs font-normal">
                      {slots.length} {slots.length === 1 ? "libre" : "libres"}
                    </Badge>
                  )}
                </div>

                {loadingDays || loadingSlots ? (
                  <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                    Buscando horarios disponibles...
                  </div>
                ) : availableDays.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-6 text-center space-y-2">
                    <CalendarX className="h-8 w-8 text-muted-foreground/60 mx-auto" />
                    <p className="text-sm font-medium">Sin disponibilidad próxima</p>
                    <p className="text-xs text-muted-foreground">
                      {workingDays.length === 0
                        ? "Este profesional todavía no configuró sus días y horarios de atención."
                        : "Todos los horarios de los próximos 60 días están ocupados o bloqueados."}
                    </p>
                  </div>
                ) : slots.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {slots.map((slot, i) => {
                      const timeStr = DateTime.fromISO(slot.start).toFormat("HH:mm");
                      return (
                        <Button
                          key={i}
                          type="button"
                          variant={
                            selectedSlot?.start === slot.start
                              ? "default"
                              : "outline"
                          }
                          className="w-full"
                          onClick={() => setSelectedSlot(slot)}
                        >
                          {timeStr}
                        </Button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-muted-foreground bg-muted/50 border border-dashed p-6 rounded-lg text-sm text-center">
                    No quedan horarios libres para esta fecha. Elegí otro día resaltado en el calendario.
                  </div>
                )}
              </div>
            </div>

            <div className="mt-8 flex justify-between pt-4 border-t">
              <Button variant="outline" onClick={() => setStep(2)}>
                Atrás
              </Button>
              <Button onClick={handleBook} disabled={!selectedSlot || loading}>
                {loading
                  ? "Confirmando..."
                  : selectedModality === "VIRTUAL"
                    ? "Confirmar Teleconsulta"
                    : "Confirmar Turno Presencial"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
