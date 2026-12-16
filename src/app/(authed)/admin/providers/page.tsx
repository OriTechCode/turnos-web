"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getProviders,
  createAdminProvider,
  type Provider,
} from "@/lib/api/providers";
import {
  getSpecialties,
  createSpecialty,
  deleteSpecialty,
  type Specialty,
} from "@/lib/api/specialties";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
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
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api/apiClient";
import { IANA_TIMEZONES } from "@/lib/constants/timezones";
import {
  User,
  MapPin,
  Clock,
  UserPlus,
  Tag,
  Plus,
  Trash2,
} from "lucide-react";

function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminProvidersPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Nuevo Profesional
  const [providerModalOpen, setProviderModalOpen] = useState(false);
  const [provDisplayName, setProvDisplayName] = useState("");
  const [provEmail, setProvEmail] = useState("");
  const [provPassword, setProvPassword] = useState("");
  const [provSpecialtyId, setProvSpecialtyId] = useState("");
  const [provTimeZone, setProvTimeZone] = useState("America/Argentina/Mendoza");
  const [creatingProvider, setCreatingProvider] = useState(false);
  const [provErrors, setProvErrors] = useState<{
    displayName?: string;
    email?: string;
    password?: string;
  }>({});

  // Modal Nueva Especialidad
  const [specialtyModalOpen, setSpecialtyModalOpen] = useState(false);
  const [specName, setSpecName] = useState("");
  const [specError, setSpecError] = useState<string | null>(null);
  const [creatingSpecialty, setCreatingSpecialty] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [provs, specs] = await Promise.all([
        getProviders(),
        getSpecialties(false),
      ]);
      setProviders(provs);
      setSpecialties(specs);
    } catch {
      toast.error("Error al cargar profesionales y especialidades");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { displayName?: string; email?: string; password?: string } = {};
    if (provDisplayName.trim().length < 2) {
      errs.displayName = "Ingresá el nombre profesional (mín. 2 caracteres)";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(provEmail.trim())) {
      errs.email = "Ingresá un correo electrónico válido";
    }
    if (provPassword.length < 6) {
      errs.password = "La contraseña debe tener al menos 6 caracteres";
    }
    setProvErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setCreatingProvider(true);
    try {
      await createAdminProvider({
        displayName: provDisplayName.trim(),
        email: provEmail.trim(),
        password: provPassword,
        specialtyId: provSpecialtyId || undefined,
        timeZone: provTimeZone || "America/Argentina/Mendoza",
      });
      toast.success("Profesional creado exitosamente");
      setProviderModalOpen(false);
      setProvDisplayName("");
      setProvEmail("");
      setProvPassword("");
      setProvSpecialtyId("");
      setProvErrors({});
      loadData();
    } catch (err: any) {
      toast.error(getApiErrorMessage(err, "No se pudo crear el profesional"));
    } finally {
      setCreatingProvider(false);
    }
  };

  const handleCreateSpecialty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (specName.trim().length < 2) {
      setSpecError("Ingresá un nombre de especialidad (mín. 2 caracteres)");
      return;
    }
    setSpecError(null);

    setCreatingSpecialty(true);
    try {
      await createSpecialty({
        name: specName.trim(),
        slug: slugify(specName),
      });
      toast.success("Especialidad agregada");
      setSpecialtyModalOpen(false);
      setSpecName("");
      setSpecError(null);
      loadData();
    } catch (err: any) {
      toast.error(getApiErrorMessage(err, "No se pudo crear la especialidad"));
    } finally {
      setCreatingSpecialty(false);
    }
  };

  const handleDeleteSpecialty = async (spec: Specialty) => {
    try {
      await deleteSpecialty(spec.id);
      toast.success(`Especialidad "${spec.name}" desactivada`);
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || "No se pudo eliminar la especialidad");
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Gestión de Profesionales
          </h1>
          <p className="text-muted-foreground mt-1">
            Alta de médicos, directorio activo y catálogo de especialidades.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setSpecialtyModalOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Nueva Especialidad
          </Button>
          <Button className="gap-2" onClick={() => setProviderModalOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Nuevo Profesional
          </Button>
        </div>
      </div>

      {/* Catálogo de Especialidades */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Tag className="h-4 w-4 text-primary" />
            Especialidades Activas ({specialties.length})
          </CardTitle>
          <CardDescription>
            Categorías médicas disponibles para asignar a profesionales.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {specialties.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay especialidades cargadas.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {specialties.map((s) => (
                <div
                  key={s.id}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 pl-3 pr-1.5 py-1 text-xs font-medium"
                >
                  <span>{s.name}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteSpecialty(s)}
                    className="p-0.5 rounded-full hover:bg-destructive/10 hover:text-destructive transition-colors"
                    title="Desactivar especialidad"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Directorio de Profesionales */}
      {loading ? (
        <div className="py-12 text-center text-muted-foreground">
          Cargando profesionales...
        </div>
      ) : providers.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <User className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">
              No hay profesionales
            </h3>
            <p className="text-muted-foreground mb-4">
              Aún no hay profesionales registrados con perfil público.
            </p>
            <Button onClick={() => setProviderModalOpen(true)}>
              Crear primer profesional
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {providers.map((p) => (
            <Card key={p.id} className="overflow-hidden flex flex-col">
              <CardHeader className="bg-muted/30 pb-4 border-b">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <CardTitle className="text-xl">{p.displayName}</CardTitle>
                    <CardDescription className="flex items-center gap-1 mt-1 font-medium text-primary">
                      {typeof p.specialty === "object"
                        ? p.specialty?.name || "Sin especialidad"
                        : p.specialty || "Sin especialidad"}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="bg-background shrink-0">
                    ID: {p.userId.substring(0, 6)}...
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    <span>
                      Zona Horaria:{" "}
                      <strong className="text-foreground">{p.timeZone}</strong>
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 mt-0.5" />
                    <span>
                      Servicios Activos:{" "}
                      <strong className="text-foreground">
                        {p.services?.length || 0}
                      </strong>
                    </span>
                  </div>
                </div>

                {p.services && p.services.length > 0 && (
                  <div className="pt-4 border-t">
                    <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">
                      Servicios Destacados
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {p.services.slice(0, 3).map((s) => (
                        <Badge
                          key={s.id}
                          variant="secondary"
                          className="text-xs font-normal"
                        >
                          {s.name} ({s.durationMinutes}m)
                        </Badge>
                      ))}
                      {p.services.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{p.services.length - 3}
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Nuevo Profesional */}
      <Dialog open={providerModalOpen} onOpenChange={setProviderModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              Dar de Alta Profesional
            </DialogTitle>
            <DialogDescription>
              Se creará la cuenta con rol PROVIDER y su perfil profesional inicial.
            </DialogDescription>
          </DialogHeader>

          <form noValidate onSubmit={handleCreateProvider} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="prov-name">Nombre Profesional</Label>
              <Input
                id="prov-name"
                maxLength={100}
                placeholder="Ej. Dr. Lucas Martínez"
                value={provDisplayName}
                onChange={(e) => {
                  setProvDisplayName(e.target.value);
                  if (provErrors.displayName) setProvErrors((p) => ({ ...p, displayName: undefined }));
                }}
              />
              {provErrors.displayName && (
                <p className="text-xs text-destructive">{provErrors.displayName}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prov-email">Correo de acceso</Label>
              <Input
                id="prov-email"
                type="email"
                maxLength={150}
                placeholder="dr.martinez@turnosalud.com"
                value={provEmail}
                onChange={(e) => {
                  setProvEmail(e.target.value);
                  if (provErrors.email) setProvErrors((p) => ({ ...p, email: undefined }));
                }}
              />
              {provErrors.email && (
                <p className="text-xs text-destructive">{provErrors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prov-pass">Contraseña inicial</Label>
              <PasswordInput
                id="prov-pass"
                maxLength={100}
                placeholder="Mínimo 6 caracteres"
                value={provPassword}
                onChange={(e) => {
                  setProvPassword(e.target.value);
                  if (provErrors.password) setProvErrors((p) => ({ ...p, password: undefined }));
                }}
              />
              {provErrors.password && (
                <p className="text-xs text-destructive">{provErrors.password}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prov-spec">Especialidad</Label>
              <select
                id="prov-spec"
                value={provSpecialtyId}
                onChange={(e) => setProvSpecialtyId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Seleccionar especialidad...</option>
                {specialties.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prov-tz">Zona Horaria (IANA)</Label>
              <select
                id="prov-tz"
                value={provTimeZone}
                onChange={(e) => setProvTimeZone(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {IANA_TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setProviderModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={creatingProvider}>
                {creatingProvider ? "Creando..." : "Crear Profesional"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Nueva Especialidad */}
      <Dialog open={specialtyModalOpen} onOpenChange={setSpecialtyModalOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5 text-primary" />
              Nueva Especialidad
            </DialogTitle>
            <DialogDescription>
              Agregá una nueva especialidad al catálogo médico.
            </DialogDescription>
          </DialogHeader>

          <form noValidate onSubmit={handleCreateSpecialty} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="spec-name">Nombre de la especialidad</Label>
              <Input
                id="spec-name"
                maxLength={80}
                placeholder="Ej. Traumatología"
                value={specName}
                onChange={(e) => {
                  setSpecName(e.target.value);
                  if (specError) setSpecError(null);
                }}
              />
              {specError && (
                <p className="text-xs text-destructive">{specError}</p>
              )}
              {specName.trim() && (
                <p className="text-xs text-muted-foreground">
                  Slug generado: <code>{slugify(specName)}</code>
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSpecialtyModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={creatingSpecialty}>
                {creatingSpecialty ? "Guardando..." : "Guardar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
