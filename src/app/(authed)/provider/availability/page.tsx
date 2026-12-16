"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api/apiClient";
import {
  getAvailabilityRules,
  addAvailabilityRule,
  deleteAvailabilityRule,
  getAvailabilityExceptions,
  addAvailabilityException,
  deleteAvailabilityException,
} from "@/lib/api/providers";
import { Trash2, Plus, Calendar, CalendarOff } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DateTime } from "luxon";

const DAYS_OF_WEEK = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

const ruleSchema = z.object({
  dayOfWeek: z.coerce.number().min(0).max(6),
  startHour: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Formato HH:mm requerido"),
  endHour: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Formato HH:mm requerido"),
});

type RuleFormValues = z.infer<typeof ruleSchema>;

const exceptionSchema = z.object({
  date: z.string().min(10, "Seleccioná una fecha"),
  startTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Hora inicio inválida"),
  endTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Hora fin inválida"),
  reason: z.string().max(200, "Máximo 200 caracteres").optional(),
});

type ExceptionFormValues = z.infer<typeof exceptionSchema>;

function timeToMinutes(timeStr: string) {
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(minutes: number) {
  const h = Math.floor(minutes / 60).toString().padStart(2, "0");
  const m = (minutes % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

export default function AvailabilityPage() {
  const [rules, setRules] = useState<any[]>([]);
  const [exceptions, setExceptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [excOpen, setExcOpen] = useState(false);

  const todayIso = DateTime.local().toFormat("yyyy-MM-dd");

  const form = useForm<RuleFormValues>({
    resolver: zodResolver(ruleSchema) as any,
    defaultValues: {
      dayOfWeek: 1,
      startHour: "09:00",
      endHour: "17:00",
    },
  });

  const excForm = useForm<ExceptionFormValues>({
    resolver: zodResolver(exceptionSchema) as any,
    defaultValues: {
      date: todayIso,
      startTime: "08:00",
      endTime: "20:00",
      reason: "",
    },
  });

  const fetchAll = async () => {
    try {
      const [rulesData, excData] = await Promise.all([
        getAvailabilityRules(),
        getAvailabilityExceptions(),
      ]);
      setRules(rulesData);
      setExceptions(excData);
    } catch {
      toast.error("Error al cargar tu disponibilidad");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  async function onSubmitRule(values: RuleFormValues) {
    const startMinute = timeToMinutes(values.startHour);
    const endMinute = timeToMinutes(values.endHour);

    if (startMinute >= endMinute) {
      toast.error("La hora de inicio debe ser anterior a la hora de fin");
      return;
    }

    try {
      await addAvailabilityRule({
        dayOfWeek: values.dayOfWeek,
        startMinute,
        endMinute,
      });
      toast.success("Regla añadida exitosamente");
      setOpen(false);
      fetchAll();
    } catch (err: any) {
      toast.error(getApiErrorMessage(err, "Error al añadir regla"));
    }
  }

  const handleDeleteRule = async (id: string) => {
    try {
      await deleteAvailabilityRule(id);
      toast.success("Regla eliminada");
      fetchAll();
    } catch {
      toast.error("Error al eliminar regla");
    }
  };

  async function onSubmitException(values: ExceptionFormValues) {
    if (timeToMinutes(values.startTime) >= timeToMinutes(values.endTime)) {
      toast.error("La hora de inicio debe ser anterior a la de fin");
      return;
    }

    try {
      await addAvailabilityException({
        startAtLocal: `${values.date}T${values.startTime}:00`,
        endAtLocal: `${values.date}T${values.endTime}:00`,
        reason: values.reason?.trim() || undefined,
      });
      toast.success("Bloqueo de fecha registrado");
      setExcOpen(false);
      excForm.reset({
        date: todayIso,
        startTime: "08:00",
        endTime: "20:00",
        reason: "",
      });
      fetchAll();
    } catch (err: any) {
      toast.error(getApiErrorMessage(err, "Error al registrar bloqueo"));
    }
  }

  const handleDeleteException = async (id: string) => {
    try {
      await deleteAvailabilityException(id);
      toast.success("Bloqueo eliminado");
      fetchAll();
    } catch {
      toast.error("Error al eliminar bloqueo");
    }
  };

  const groupedRules = rules.reduce((acc, rule) => {
    const day = rule.dayOfWeek;
    if (!acc[day]) acc[day] = [];
    acc[day].push(rule);
    return acc;
  }, {} as Record<number, any[]>);

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Mi Disponibilidad</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
            Configurá tus franjas semanales de atención y bloqueos puntuales (vacaciones o feriados).
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Dialog open={excOpen} onOpenChange={setExcOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full sm:w-auto">
                <CalendarOff className="mr-2 h-4 w-4" />
                Bloquear Fecha
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nuevo Bloqueo / Excepción</DialogTitle>
              </DialogHeader>
              <form noValidate className="space-y-4" onSubmit={excForm.handleSubmit(onSubmitException)}>
                <div className="space-y-2">
                  <Label htmlFor="exc-date">Fecha</Label>
                  <Input id="exc-date" type="date" min={todayIso} {...excForm.register("date")} />
                  {excForm.formState.errors.date && (
                    <p className="text-xs text-destructive">{excForm.formState.errors.date.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="exc-start">Desde</Label>
                    <Input id="exc-start" type="time" {...excForm.register("startTime")} />
                    {excForm.formState.errors.startTime && (
                      <p className="text-xs text-destructive">{excForm.formState.errors.startTime.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="exc-end">Hasta</Label>
                    <Input id="exc-end" type="time" {...excForm.register("endTime")} />
                    {excForm.formState.errors.endTime && (
                      <p className="text-xs text-destructive">{excForm.formState.errors.endTime.message}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="exc-reason">Motivo (opcional)</Label>
                  <Input
                    id="exc-reason"
                    maxLength={200}
                    placeholder="Ej. Feriado, Congreso médico, Vacaciones..."
                    {...excForm.register("reason")}
                  />
                  {excForm.formState.errors.reason && (
                    <p className="text-xs text-destructive">{excForm.formState.errors.reason.message}</p>
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={excForm.formState.isSubmitting}>
                    {excForm.formState.isSubmitting ? "Guardando..." : "Guardar Bloqueo"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                Añadir Horario
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nuevo Horario de Atención</DialogTitle>
              </DialogHeader>
              <form noValidate className="space-y-4" onSubmit={form.handleSubmit(onSubmitRule)}>
                <div className="space-y-2">
                  <Label htmlFor="dayOfWeek">Día de la semana</Label>
                  <select
                    {...form.register("dayOfWeek")}
                    className="w-full border rounded-md p-2 bg-background"
                  >
                    {DAYS_OF_WEEK.map((day, index) => (
                      <option key={index} value={index}>{day}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startHour">Hora Inicio (HH:mm)</Label>
                    <Input id="startHour" type="time" {...form.register("startHour")} />
                    {form.formState.errors.startHour && (
                      <p className="text-xs text-destructive">{form.formState.errors.startHour.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="endHour">Hora Fin (HH:mm)</Label>
                    <Input id="endHour" type="time" {...form.register("endHour")} />
                    {form.formState.errors.endHour && (
                      <p className="text-xs text-destructive">{form.formState.errors.endHour.message}</p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting ? "Añadiendo..." : "Añadir Horario"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Franjas Semanales */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Horarios Semanales Recurrentes</h2>
        {loading ? (
          <div>Cargando horarios...</div>
        ) : rules.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">No tenés horarios configurados</h3>
              <p className="text-muted-foreground mb-6">Añadí al menos una franja semanal para que los pacientes puedan reservarte.</p>
              <Button onClick={() => setOpen(true)}>Configurar Disponibilidad</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {DAYS_OF_WEEK.map((dayName, dayIndex) => {
              const dayRules = groupedRules[dayIndex];
              if (!dayRules) return null;

              return (
                <Card key={dayIndex}>
                  <CardHeader className="pb-3 border-b bg-muted/20">
                    <CardTitle className="text-lg">{dayName}</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    {dayRules.map((rule: any) => (
                      <div key={rule.id} className="flex items-center justify-between p-3 bg-muted/40 rounded-md border">
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <Calendar className="h-4 w-4 text-primary" />
                          {minutesToTime(rule.startMinute)} - {minutesToTime(rule.endMinute)}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10"
                          onClick={() => handleDeleteRule(rule.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Excepciones / Bloqueos Puntuales */}
      <Card>
        <CardHeader className="pb-3 border-b bg-muted/20">
          <CardTitle className="text-base flex items-center gap-2">
            <CalendarOff className="h-4 w-4 text-amber-500" />
            Excepciones y Bloqueos Puntuales ({exceptions.length})
          </CardTitle>
          <CardDescription>
            Fechas y horarios específicos en los que no recibirás reservas (feriados, licencias o vacaciones).
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4 space-y-2.5">
          {exceptions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No tenés bloqueos puntuales cargados.
            </p>
          ) : (
            exceptions.map((exc: any) => {
              const start = DateTime.fromISO(exc.startAt).setLocale("es");
              const end = DateTime.fromISO(exc.endAt).setLocale("es");
              return (
                <div
                  key={exc.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-md border bg-muted/30 text-sm"
                >
                  <div>
                    <p className="font-medium">
                      {start.toFormat("dd/MM/yyyy")} · {start.toFormat("HH:mm")} a {end.toFormat("HH:mm")} hs
                    </p>
                    {exc.reason && (
                      <p className="text-xs text-muted-foreground mt-0.5">{exc.reason}</p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:bg-destructive/10 shrink-0"
                    onClick={() => handleDeleteException(exc.id)}
                    title="Eliminar bloqueo"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
