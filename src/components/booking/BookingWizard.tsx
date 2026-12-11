"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getProviders, Provider, Service } from "@/lib/api/providers";
import { getProviderSlots } from "@/lib/api/slots";
import { createAppointment } from "@/lib/api/appointments";
import type { AppointmentModality } from "@/types/appointments";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { DateTime } from "luxon";
import { Building2, Video } from "lucide-react";

export function BookingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [providers, setProviders] = useState<Provider[]>([]);

  // Selections
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedModality, setSelectedModality] =
    useState<AppointmentModality>("PRESENTIAL");
  const [selectedDate, setSelectedDate] = useState<string>(
    DateTime.local().plus({ days: 1 }).toFormat("yyyy-MM-dd"),
  );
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

  useEffect(() => {
    if (step === 3 && selectedProvider && selectedService) {
      setSelectedSlot(null);
      loadSlots(selectedDate);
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
      toast.error(err.response?.data?.message || "Error al reservar el turno");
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

            <div className="flex flex-col md:flex-row gap-8 pt-2">
              <div className="md:w-1/3 space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Fecha</p>
                <input
                  type="date"
                  value={selectedDate}
                  min={DateTime.local().toFormat("yyyy-MM-dd")}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full border rounded-md p-3 bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="md:w-2/3 space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Horarios disponibles
                </p>
                {loadingSlots ? (
                  <div className="text-muted-foreground">Buscando horarios...</div>
                ) : slots.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {slots.map((slot, i) => {
                      const timeStr = DateTime.fromISO(slot.start).toFormat("HH:mm");
                      return (
                        <Button
                          key={i}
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
                  <div className="text-muted-foreground bg-muted p-4 rounded-md text-sm">
                    No hay horarios disponibles para esta fecha. Probá con un día hábil (Lunes a Viernes).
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
