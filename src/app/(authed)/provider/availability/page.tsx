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
import { getAvailabilityRules, addAvailabilityRule, deleteAvailabilityRule } from "@/lib/api/providers";
import { Trash2, Plus, Calendar } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const DAYS_OF_WEEK = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

const schema = z.object({
  dayOfWeek: z.coerce.number().min(0).max(6),
  startHour: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Formato HH:mm requerido"),
  endHour: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Formato HH:mm requerido"),
});

type FormValues = z.infer<typeof schema>;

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
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const form = useForm<FormValues>({ 
    resolver: zodResolver(schema) as any,
    defaultValues: {
      dayOfWeek: 1,
      startHour: "09:00",
      endHour: "17:00",
    }
  });

  const fetchRules = async () => {
    try {
      const data = await getAvailabilityRules();
      setRules(data);
    } catch (error) {
      toast.error("Error al cargar reglas de disponibilidad");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  async function onSubmit(values: FormValues) {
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
      fetchRules();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Error al añadir regla");
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteAvailabilityRule(id);
      toast.success("Regla eliminada");
      fetchRules();
    } catch (error) {
      toast.error("Error al eliminar regla");
    }
  };

  // Agrupar reglas por día
  const groupedRules = rules.reduce((acc, rule) => {
    const day = rule.dayOfWeek;
    if (!acc[day]) acc[day] = [];
    acc[day].push(rule);
    return acc;
  }, {} as Record<number, any[]>);

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Mi Disponibilidad</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
            Configura los días y horarios en los que ofreces turnos.
          </p>
        </div>
        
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
            <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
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
                  <Input 
                    id="startHour" 
                    type="time"
                    {...form.register("startHour")} 
                  />
                  {form.formState.errors.startHour && (
                    <p className="text-xs text-destructive">{form.formState.errors.startHour.message}</p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="endHour">Hora Fin (HH:mm)</Label>
                  <Input 
                    id="endHour" 
                    type="time"
                    {...form.register("endHour")} 
                  />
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

      {loading ? (
        <div>Cargando horarios...</div>
      ) : rules.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Calendar className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">No tienes horarios configurados</h3>
            <p className="text-muted-foreground mb-6">Añade al menos un horario para que los pacientes puedan reservarte.</p>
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
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(rule.id)}>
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
  );
}
