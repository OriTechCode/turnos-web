"use client";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { api } from "@/lib/api/apiClient";
import { getSpecialties, type Specialty } from "@/lib/api/specialties";
import { PenTool, Upload, Eraser, Trash2, Save, Check, KeyRound } from "lucide-react";
import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";

const schema = z.object({
  displayName: z.string().min(2, "Mínimo 2 caracteres"),
  specialtyId: z.string().optional(),
  licenseNumber: z.string().max(60).optional(),
  timeZone: z.string().min(2, "Zona horaria es requerida"),
  bio: z.string().max(500).optional(),
});
type FormValues = z.infer<typeof schema>;

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [signatureUrl, setSignatureUrl] = useState<string>("");
  const [hasDrawing, setHasDrawing] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    async function load() {
      try {
        const [specs, profileRes] = await Promise.all([
          getSpecialties(false).catch(() => []),
          api.get("/providers/me/profile").catch((err) => {
            if (err.response?.status === 404) return null;
            throw err;
          }),
        ]);

        setSpecialties(specs);

        if (profileRes?.data) {
          const data = profileRes.data;
          form.reset({
            displayName: data.displayName || "",
            specialtyId: data.specialtyId || data.specialty?.id || "",
            licenseNumber: data.licenseNumber || "",
            timeZone:
              data.timeZone ||
              Intl.DateTimeFormat().resolvedOptions().timeZone,
            bio: data.bio || "",
          });
          setSignatureUrl(data.signatureUrl || "");
        } else {
          form.reset({
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          });
        }
      } catch {
        toast.error("Error al cargar el perfil profesional");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [form]);

  // Canvas drawing helpers (mouse + touch)
  const getCanvasPoint = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
  ) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ("touches" in e && e.touches.length > 0) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    const me = e as React.MouseEvent<HTMLCanvasElement>;
    return {
      x: (me.clientX - rect.left) * scaleX,
      y: (me.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    isDrawingRef.current = true;
    const { x, y } = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
  ) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasDrawing(true);
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawing(false);
  };

  const applyCanvasSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawing) {
      toast.error("Dibujá tu firma en el recuadro primero");
      return;
    }
    const dataUrl = canvas.toDataURL("image/png");
    setSignatureUrl(dataUrl);
    toast.success("Firma aplicada. Tocá 'Guardar Cambios' para persistirla.");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Seleccioná un archivo de imagen (PNG o JPG)");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast.error("La imagen debe pesar menos de 3 MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 500;
        const maxH = 180;
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);

        const offscreen = document.createElement("canvas");
        offscreen.width = w;
        offscreen.height = h;
        const ctx = offscreen.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        setSignatureUrl(offscreen.toDataURL("image/png"));
        toast.success("Imagen de firma cargada. Tocá 'Guardar Cambios'.");
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  async function onSubmit(values: FormValues) {
    try {
      await api.post("/providers/me/profile", {
        displayName: values.displayName.trim(),
        specialtyId: values.specialtyId || "",
        licenseNumber: values.licenseNumber?.trim() || "",
        timeZone: values.timeZone.trim(),
        bio: values.bio?.trim() || "",
        signatureUrl: signatureUrl || "",
      });
      toast.success("Perfil y firma guardados correctamente");
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || "Error al guardar el perfil",
      );
    }
  }

  if (loading) {
    return (
      <div className="p-6 text-muted-foreground">Cargando perfil profesional...</div>
    );
  }

  const watchedName = form.watch("displayName");
  const watchedLicense = form.watch("licenseNumber");
  const watchedSpecId = form.watch("specialtyId");
  const selectedSpecName =
    specialties.find((s) => s.id === watchedSpecId)?.name || "";

  return (
    <div className="max-w-3xl mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Mi Perfil Profesional</h1>
        <p className="text-muted-foreground mt-1">
          Configurá tus datos públicos, matrícula y firma digital para los informes PDF.
        </p>
      </div>

      <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>Datos Profesionales</CardTitle>
            <CardDescription>
              Esta información será visible para los pacientes al reservar y en sus informes médicos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="displayName">Nombre a mostrar</Label>
                <Input
                  id="displayName"
                  placeholder="Ej. Dr. Carlos Gómez"
                  {...form.register("displayName")}
                />
                {form.formState.errors.displayName && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.displayName.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="licenseNumber">Matrícula Profesional</Label>
                <Input
                  id="licenseNumber"
                  placeholder="Ej. M.P. 14.520"
                  {...form.register("licenseNumber")}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="specialtyId">Especialidad</Label>
                <select
                  id="specialtyId"
                  {...form.register("specialtyId")}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Sin especialidad asignada</option>
                  {specialties.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="timeZone">Zona Horaria (IANA)</Label>
                <Input
                  id="timeZone"
                  placeholder="America/Argentina/Mendoza"
                  {...form.register("timeZone")}
                />
                {form.formState.errors.timeZone && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.timeZone.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Biografía / Presentación breve</Label>
              <textarea
                id="bio"
                rows={2}
                placeholder="Especialidad, formación o enfoque de atención..."
                {...form.register("bio")}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </CardContent>
        </Card>

        {/* Firma Digital */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PenTool className="h-5 w-5 text-primary" />
              Firma Digital del Profesional
            </CardTitle>
            <CardDescription>
              Dibujá tu firma en el recuadro o subí una imagen PNG/JPG. Se incluirá automáticamente en los Informes Médicos y Recetas en PDF.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-xs text-muted-foreground">
                  Dibujá tu firma aquí (mouse o pantalla táctil)
                </Label>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs gap-1"
                    onClick={clearCanvas}
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    Limpiar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="h-7 text-xs gap-1"
                    onClick={applyCanvasSignature}
                    disabled={!hasDrawing}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Usar este dibujo
                  </Button>
                </div>
              </div>

              <div className="rounded-lg border-2 border-dashed border-input bg-white overflow-hidden">
                <canvas
                  ref={canvasRef}
                  width={600}
                  height={160}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-36 cursor-crosshair touch-none block"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                Subir imagen de firma (PNG/JPG)
              </Button>

              {signatureUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-destructive hover:text-destructive"
                  onClick={() => setSignatureUrl("")}
                >
                  <Trash2 className="h-4 w-4" />
                  Quitar firma
                </Button>
              )}
            </div>

            {/* Vista previa del sello en PDF */}
            <div className="rounded-lg border bg-white text-slate-900 p-5 flex flex-col items-center justify-center">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 mb-3 self-start">
                Vista previa en Informe PDF
              </p>
              <div className="min-h-[68px] flex items-center justify-center">
                {signatureUrl ? (
                  <img
                    src={signatureUrl}
                    alt="Firma del profesional"
                    className="max-h-20 max-w-[240px] object-contain"
                  />
                ) : (
                  <span className="text-xs italic text-slate-400">
                    Sin firma cargada todavía
                  </span>
                )}
              </div>
              <div className="mt-2 pt-2 border-t border-slate-800 text-center min-w-[220px]">
                <p className="font-semibold text-sm">
                  {watchedName || "Nombre del Profesional"}
                </p>
                <p className="text-xs text-slate-600">
                  {[selectedSpecName, watchedLicense].filter(Boolean).join(" · ") ||
                    "Especialidad / Matrícula"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button
            type="submit"
            size="lg"
            className="gap-2"
            disabled={form.formState.isSubmitting}
          >
            <Save className="h-4 w-4" />
            {form.formState.isSubmitting ? "Guardando..." : "Guardar Cambios"}
          </Button>
        </div>
      </form>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              Seguridad de la Cuenta
            </CardTitle>
            <CardDescription>
              Si recibiste una contraseña inicial del administrador, podés cambiarla aquí por una clave propia.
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
