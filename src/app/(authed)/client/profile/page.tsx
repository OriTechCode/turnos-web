"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { getMyClientProfile, upsertMyClientProfile } from "@/lib/api/clients";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { UserCircle, Save, KeyRound } from "lucide-react";
import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";

const schema = z.object({
  firstName: z.string().min(2, "Ingresá tu nombre"),
  lastName: z.string().min(2, "Ingresá tu apellido"),
  document: z.string().optional(),
  phone: z.string().optional(),
  birthDate: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function ClientProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: "",
      lastName: "",
      document: "",
      phone: "",
      birthDate: "",
    },
  });

  useEffect(() => {
    async function load() {
      try {
        const data = await getMyClientProfile();
        form.reset({
          firstName: data.firstName || "",
          lastName: data.lastName || "",
          document: data.document || "",
          phone: data.phone || "",
          birthDate: data.birthDate ? data.birthDate.slice(0, 10) : "",
        });
      } catch (err: any) {
        if (err.response?.status !== 404) {
          toast.error("No se pudo cargar tu perfil");
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [form]);

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    try {
      await upsertMyClientProfile({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        document: values.document?.trim() || undefined,
        phone: values.phone?.trim() || undefined,
        birthDate: values.birthDate ? new Date(values.birthDate).toISOString() : undefined,
      });
      toast.success("Perfil actualizado correctamente");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Error al guardar el perfil");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-muted-foreground">Cargando perfil...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto py-6">
      <div className="mb-8 flex items-center gap-3">
        <div className="p-3 rounded-xl bg-primary/10 text-primary">
          <UserCircle className="h-7 w-7" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mi Perfil de Paciente</h1>
          <p className="text-muted-foreground mt-1">
            Mantené tus datos actualizados para tus consultas y comprobantes médicos.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Información Personal</CardTitle>
          <CardDescription>
            Estos datos serán visibles para el profesional al momento de tu atención.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">Nombre</Label>
                <Input id="firstName" {...form.register("firstName")} placeholder="Ej. Juan" />
                {form.formState.errors.firstName && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.firstName.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="lastName">Apellido</Label>
                <Input id="lastName" {...form.register("lastName")} placeholder="Ej. Pérez" />
                {form.formState.errors.lastName && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.lastName.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="document">DNI / Documento</Label>
                <Input id="document" {...form.register("document")} placeholder="Ej. 38921443" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Teléfono de contacto</Label>
                <Input id="phone" {...form.register("phone")} placeholder="Ej. +54 9 261 555-1234" />
              </div>
            </div>

            <div className="space-y-2 max-w-xs">
              <Label htmlFor="birthDate">Fecha de nacimiento</Label>
              <Input id="birthDate" type="date" {...form.register("birthDate")} />
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit" disabled={saving} className="gap-2">
                <Save className="h-4 w-4" />
                {saving ? "Guardando..." : "Guardar cambios"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              Seguridad de la Cuenta
            </CardTitle>
            <CardDescription>
              Actualizá tu contraseña de acceso cuando lo necesites.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 w-full sm:w-auto shrink-0"
            onClick={() => setPwdOpen(true)}
          >
            <KeyRound className="h-4 w-4" />
            Cambiar contraseña
          </Button>
        </CardHeader>
      </Card>

      <ChangePasswordDialog open={pwdOpen} onOpenChange={setPwdOpen} />
    </div>
  );
}
