"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "@/lib/api/apiClient";
import { Clock, Plus, Settings, Video, Building2, DollarSign } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const schema = z.object({
  name: z.string().min(2, "Mínimo 2 caracteres").max(100, "Máximo 100 caracteres"),
  durationMinutes: z.coerce
    .number()
    .min(5, "Mínimo 5 min")
    .max(480, "Máximo 480 min"),
  bufferMinutes: z.coerce
    .number()
    .min(0, "Mínimo 0 min")
    .max(120, "Máximo 120 min")
    .default(0),
  price: z.coerce
    .number()
    .min(0, "No puede ser negativo")
    .max(10000000, "Monto máximo excedido")
    .optional(),
  allowVirtual: z.boolean().default(true),
});
type FormValues = z.infer<typeof schema>;

export default function ServicesPage() {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      bufferMinutes: 0,
      durationMinutes: 30,
      price: 15000,
      allowVirtual: true,
    },
  });

  const fetchServices = async () => {
    try {
      const { data } = await api.get("/providers/me/services");
      setServices(data);
    } catch {
      toast.error("Error al cargar servicios");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  async function onSubmit(values: FormValues) {
    try {
      await api.post("/providers/me/services", values);
      toast.success("Servicio creado exitosamente");
      setOpen(false);
      form.reset({
        name: "",
        durationMinutes: 30,
        bufferMinutes: 0,
        price: 15000,
        allowVirtual: true,
      });
      fetchServices();
    } catch (err: any) {
      toast.error(getApiErrorMessage(err, "Error al crear servicio"));
    }
  }

  const toggleStatus = async (id: string, currentStatus: boolean) => {
    try {
      await api.patch(`/providers/me/services/${id}`, { isActive: !currentStatus });
      toast.success("Estado actualizado");
      fetchServices();
    } catch {
      toast.error("Error al actualizar estado");
    }
  };

  const toggleVirtual = async (id: string, currentVirtual: boolean) => {
    try {
      await api.patch(`/providers/me/services/${id}`, {
        allowVirtual: !currentVirtual,
      });
      toast.success("Modalidad actualizada");
      fetchServices();
    } catch {
      toast.error("Error al actualizar modalidad");
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Mis Servicios</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
            Configurá los servicios médicos, aranceles y si admiten teleconsulta.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto">
              <Plus className="mr-2 h-4 w-4" />
              Nuevo Servicio
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Crear Servicio</DialogTitle>
            </DialogHeader>
            <form noValidate className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
              <div className="space-y-2">
                <Label htmlFor="name">Nombre del servicio</Label>
                <Input
                  id="name"
                  maxLength={100}
                  placeholder="Consulta Cardiológica"
                  {...form.register("name")}
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="durationMinutes">Duración (min)</Label>
                  <Input
                    id="durationMinutes"
                    type="number"
                    min={5}
                    max={480}
                    {...form.register("durationMinutes")}
                  />
                  {form.formState.errors.durationMinutes && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.durationMinutes.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bufferMinutes">Descanso (min)</Label>
                  <Input
                    id="bufferMinutes"
                    type="number"
                    min={0}
                    max={120}
                    {...form.register("bufferMinutes")}
                  />
                  {form.formState.errors.bufferMinutes && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.bufferMinutes.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="price">Arancel ($)</Label>
                  <Input
                    id="price"
                    type="number"
                    min={0}
                    max={10000000}
                    {...form.register("price")}
                  />
                  {form.formState.errors.price && (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.price.message}
                    </p>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2.5 rounded-md border p-3 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  {...form.register("allowVirtual")}
                  className="accent-primary h-4 w-4"
                />
                <div>
                  <p className="font-medium">Habilitar modalidad Teleconsulta (Whereby)</p>
                  <p className="text-xs text-muted-foreground">
                    Si se desmarca, el paciente solo podrá reservar este servicio en consultorio presencial.
                  </p>
                </div>
              </label>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Creando..." : "Crear Servicio"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div>Cargando servicios...</div>
      ) : services.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <Settings className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">
              No tenés servicios
            </h3>
            <p className="text-muted-foreground mb-6">
              Creá tu primer servicio para empezar a recibir turnos.
            </p>
            <Button onClick={() => setOpen(true)}>Crear Servicio</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {services.map((service) => (
            <Card key={service.id} className="overflow-hidden">
              <CardHeader className="pb-3 border-b bg-muted/20">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-xl">{service.name}</CardTitle>
                  <Badge variant={service.isActive ? "default" : "secondary"}>
                    {service.isActive ? "Activo" : "Inactivo"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <strong>{service.durationMinutes} min</strong>
                  </span>
                  {service.bufferMinutes > 0 && (
                    <span>· Descanso: {service.bufferMinutes} min</span>
                  )}
                  {service.price ? (
                    <span className="flex items-center gap-0.5 font-semibold text-foreground">
                      <DollarSign className="h-3.5 w-3.5 text-primary" />
                      {service.price.toLocaleString("es-AR")}
                    </span>
                  ) : null}
                </div>

                <div>
                  {service.allowVirtual === false ? (
                    <Badge variant="outline" className="gap-1 text-xs">
                      <Building2 className="h-3 w-3" /> Solo Presencial
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="gap-1 text-xs border-teal-600/40 text-teal-700 dark:text-teal-400"
                    >
                      <Video className="h-3 w-3" /> Presencial + Teleconsulta
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-2 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      toggleVirtual(service.id, service.allowVirtual !== false)
                    }
                  >
                    {service.allowVirtual === false
                      ? "Habilitar Virtual"
                      : "Solo Presencial"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleStatus(service.id, service.isActive)}
                  >
                    {service.isActive ? "Desactivar" : "Activar"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
