"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { DateTime } from "luxon";
import {
  getClinicalRecordByAppointment,
  getPatientClinicalHistory,
  upsertClinicalRecord,
  type ClinicalRecordResponse,
  type PatientHistoryEntry,
  type PrescriptionItem,
  type VitalSigns,
} from "@/lib/api/clinicalRecords";
import { ensureMeetingRoom } from "@/lib/api/appointments";
import { ClinicalReportPrintDialog } from "@/components/appointments/ClinicalReportPrintDialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  HeartPulse,
  History,
  Lock,
  Pill,
  Plus,
  Printer,
  Save,
  ShieldAlert,
  Trash2,
  User,
  ChevronDown,
  ChevronUp,
  Video,
  Building2,
  ExternalLink,
  Loader2,
} from "lucide-react";

type SaveState = "idle" | "saving" | "saved" | "error";

export default function AttentionWorkspacePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const appointmentId = params?.id;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ClinicalRecordResponse | null>(null);
  const [history, setHistory] = useState<PatientHistoryEntry[]>([]);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [printOpen, setPrintOpen] = useState(false);

  // Whereby embedded box state (for VIRTUAL modality)
  const [videoOpen, setVideoOpen] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoRoomUrl, setVideoRoomUrl] = useState<string | null>(null);
  const [videoNotice, setVideoNotice] = useState<string | null>(null);

  // Clinical record state
  const [reason, setReason] = useState("");
  const [anamnesis, setAnamnesis] = useState("");
  const [physicalExam, setPhysicalExam] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [treatment, setTreatment] = useState("");
  const [indications, setIndications] = useState("");
  const [privateNotes, setPrivateNotes] = useState("");
  const [vitalSigns, setVitalSigns] = useState<VitalSigns>({
    bloodPressure: "",
    heartRate: "",
    temperature: "",
    oxygenSaturation: "",
    weight: "",
  });
  const [prescriptions, setPrescriptions] = useState<PrescriptionItem[]>([]);

  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [finalizing, setFinalizing] = useState(false);
  const [vitalsExpanded, setVitalsExpanded] = useState(true);
  const [diagnosisError, setDiagnosisError] = useState(false);

  const hydratedRef = useRef(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const diagnosisInputRef = useRef<HTMLInputElement | null>(null);

  const loadWorkspace = useCallback(async () => {
    if (!appointmentId) return;
    setLoading(true);
    try {
      const res = await getClinicalRecordByAppointment(appointmentId);
      setData(res);

      const rec = res.clinicalRecord;
      const hasExistingVitals = Boolean(
        rec?.vitalSigns && Object.values(rec.vitalSigns).some(Boolean),
      );
      setVitalsExpanded(
        res.appointment.modality !== "VIRTUAL" || hasExistingVitals,
      );
      if (rec) {
        setReason(rec.reason || "");
        setAnamnesis(rec.anamnesis || "");
        setPhysicalExam(rec.physicalExam || "");
        setDiagnosis(rec.diagnosis || "");
        setTreatment(rec.treatment || "");
        setIndications(rec.indications || "");
        setPrivateNotes(rec.privateNotes || "");
        setVitalSigns({
          bloodPressure: rec.vitalSigns?.bloodPressure || "",
          heartRate: rec.vitalSigns?.heartRate || "",
          temperature: rec.vitalSigns?.temperature || "",
          oxygenSaturation: rec.vitalSigns?.oxygenSaturation || "",
          weight: rec.vitalSigns?.weight || "",
        });
        setPrescriptions(Array.isArray(rec.prescriptions) ? rec.prescriptions : []);
        if (rec.updatedAt) {
          setLastSavedAt(DateTime.fromISO(rec.updatedAt).toFormat("HH:mm"));
        }
      }

      if (res.appointment?.client?.id) {
        const hist = await getPatientClinicalHistory(res.appointment.client.id);
        setHistory(hist.filter((h) => h.appointmentId !== appointmentId));
      }

      setTimeout(() => {
        hydratedRef.current = true;
      }, 100);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "No se pudo abrir la ficha clínica");
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const buildPayload = useCallback(
    (finalize = false) => ({
      reason,
      anamnesis,
      physicalExam,
      diagnosis,
      treatment,
      indications,
      privateNotes,
      vitalSigns,
      prescriptions: prescriptions.filter((p) => p.medication.trim().length > 0),
      finalize,
    }),
    [
      reason,
      anamnesis,
      physicalExam,
      diagnosis,
      treatment,
      indications,
      privateNotes,
      vitalSigns,
      prescriptions,
    ],
  );

  // Auto-guardado con debounce para la ficha clínica en curso
  useEffect(() => {
    if (!hydratedRef.current || !data?.canEdit || !appointmentId) return;

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSaveState("saving");
      try {
        await upsertClinicalRecord(appointmentId, buildPayload(false));
        setSaveState("saved");
        setLastSavedAt(DateTime.now().toFormat("HH:mm"));
      } catch {
        setSaveState("error");
      }
    }, 1500);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [
    reason,
    anamnesis,
    physicalExam,
    diagnosis,
    treatment,
    indications,
    privateNotes,
    vitalSigns,
    prescriptions,
    data?.canEdit,
    appointmentId,
    buildPayload,
  ]);

  const handleManualSave = async (finalize = false) => {
    if (!appointmentId) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (finalize && !diagnosis.trim()) {
      setDiagnosisError(true);
      toast.error("Completá el Diagnóstico Principal para finalizar la atención");
      diagnosisInputRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      diagnosisInputRef.current?.focus();
      return;
    }
    setDiagnosisError(false);

    if (finalize) setFinalizing(true);
    else setSaveState("saving");

    try {
      const updated = await upsertClinicalRecord(appointmentId, buildPayload(finalize));
      setSaveState("saved");
      setLastSavedAt(DateTime.now().toFormat("HH:mm"));
      if (finalize) {
        toast.success("Atención finalizada y ficha guardada");
        setData((prev) =>
          prev
            ? {
                ...prev,
                appointment: { ...prev.appointment, status: updated.status },
                clinicalRecord: updated.clinicalRecord,
                canEdit: updated.canEdit,
                editWindowEndsAt: updated.editWindowEndsAt,
              }
            : prev,
        );
      } else {
        toast.success("Borrador guardado");
      }
    } catch (err: any) {
      setSaveState("error");
      toast.error(err.response?.data?.message || "Error al guardar la ficha");
    } finally {
      setFinalizing(false);
    }
  };

  const addPrescription = () => {
    setPrescriptions((prev) => [
      ...prev,
      { medication: "", dose: "", frequency: "", duration: "" },
    ]);
  };

  const updatePrescription = (
    idx: number,
    field: keyof PrescriptionItem,
    value: string,
  ) => {
    setPrescriptions((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)),
    );
  };

  const removePrescription = (idx: number) => {
    setPrescriptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleToggleVideoRoom = async () => {
    if (videoOpen) {
      setVideoOpen(false);
      return;
    }
    setVideoOpen(true);
    if (videoRoomUrl || !appointmentId) return;

    setVideoLoading(true);
    setVideoNotice(null);
    try {
      const res = await ensureMeetingRoom(appointmentId);
      if (res.roomUrl) {
        setVideoRoomUrl(res.roomUrl);
      } else {
        setVideoNotice(
          res.message ||
            "Configurá WHEREBY_API_KEY en turnos-api/.env para activar la sala de video en vivo.",
        );
      }
    } catch (err: any) {
      setVideoNotice(
        err.response?.data?.message ||
          "No se pudo inicializar la sala de videollamada",
      );
    } finally {
      setVideoLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Cargando escritorio de atención clínica...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-12 text-center space-y-4">
        <p className="text-destructive">No se encontró la consulta solicitada.</p>
        <Button variant="outline" onClick={() => router.push("/provider/agenda")}>
          Volver a la Agenda
        </Button>
      </div>
    );
  }

  const { appointment, canEdit, editWindowEndsAt, providerReadiness } = data;
  const isProviderReady =
    providerReadiness?.isReady ??
    Boolean(
      appointment.provider?.licenseNumber?.trim() &&
        appointment.provider?.signatureUrl?.trim(),
    );
  const clientProfile = appointment.client?.clientProfile;
  const patientName = clientProfile
    ? `${clientProfile.firstName} ${clientProfile.lastName}`.trim()
    : appointment.client?.email;

  const remainingHours = editWindowEndsAt
    ? Math.max(0, Math.round(DateTime.fromISO(editWindowEndsAt).diffNow("hours").hours))
    : null;

  return (
    <div className="max-w-7xl mx-auto py-4 space-y-6">
      {/* Barra superior contextual */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-start gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push("/provider/agenda")}
            title="Volver a la agenda"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{patientName}</h1>
              <Badge
                variant={appointment.status === "COMPLETED" ? "secondary" : "default"}
              >
                {appointment.status === "COMPLETED"
                  ? "Atendido"
                  : appointment.status === "CONFIRMED"
                    ? "Confirmado"
                    : appointment.status === "CANCELLED"
                      ? "Cancelado"
                      : appointment.status === "NO_SHOW"
                        ? "Ausente"
                        : appointment.status}
              </Badge>
              {appointment.modality === "VIRTUAL" ? (
                <Badge className="bg-teal-600 text-white gap-1">
                  <Video className="h-3 w-3" /> Teleconsulta
                </Badge>
              ) : (
                <Badge variant="outline" className="gap-1">
                  <Building2 className="h-3 w-3" /> Presencial
                </Badge>
              )}
              {editWindowEndsAt && (
                <Badge
                  variant="outline"
                  className={
                    canEdit
                      ? "border-amber-500/50 text-amber-600 dark:text-amber-400"
                      : "border-destructive/50 text-destructive"
                  }
                >
                  {canEdit
                    ? `Ventana de adenda: ${remainingHours}h restantes`
                    : "Ficha bloqueada (>72h)"}
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground mt-1">
              <span>{appointment.service.name}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {DateTime.fromISO(appointment.startAt)
                  .setLocale("es")
                  .toFormat("dd/MM/yyyy HH:mm")}{" "}
                hs
              </span>
              {clientProfile?.document && (
                <>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(clientProfile.document!);
                      toast.success("DNI copiado");
                    }}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    DNI: {clientProfile.document} <Copy className="h-3 w-3" />
                  </button>
                </>
              )}
              {clientProfile?.phone && (
                <>
                  <span>•</span>
                  <span>Tel: {clientProfile.phone}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* SaveStatusIndicator */}
          <div className="text-xs text-muted-foreground px-2.5 py-1 rounded-md bg-muted/60">
            {saveState === "saving" && "Guardando cambios..."}
            {saveState === "saved" && lastSavedAt && `Guardado a las ${lastSavedAt}`}
            {saveState === "error" && (
              <span className="text-destructive">Error al auto-guardar</span>
            )}
            {saveState === "idle" &&
              (lastSavedAt ? `Último guardado: ${lastSavedAt}` : "Auto-guardado activo")}
          </div>

          {appointment.modality === "VIRTUAL" && (
            <Button
              size="sm"
              className="gap-1.5 bg-teal-600 hover:bg-teal-700 text-white"
              onClick={handleToggleVideoRoom}
            >
              <Video className="h-4 w-4" />
              {videoOpen ? "Ocultar Videollamada" : "Abrir Sala Whereby"}
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setPrintOpen(true)}
          >
            <Printer className="h-4 w-4" />
            Informe PDF
          </Button>

          {canEdit && (
            <>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => handleManualSave(false)}
                disabled={saveState === "saving"}
              >
                <Save className="h-4 w-4" />
                Guardar
              </Button>
              <Button
                size="sm"
                className="gap-1.5"
                onClick={() => handleManualSave(true)}
                disabled={finalizing || !isProviderReady}
                title={
                  !isProviderReady
                    ? "Completá tu Matrícula Profesional y Firma Digital en Mi Perfil para finalizar"
                    : undefined
                }
              >
                <CheckCircle2 className="h-4 w-4" />
                {appointment.status === "COMPLETED"
                  ? "Guardar Adenda"
                  : finalizing
                    ? "Finalizando..."
                    : "Finalizar Atención"}
              </Button>
            </>
          )}
        </div>
      </div>

      {canEdit && !isProviderReady && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3.5 text-sm text-amber-700 dark:text-amber-300">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Faltan datos obligatorios para finalizar la atención</p>
              <p className="text-xs mt-0.5">
                Debés cargar tu{" "}
                {!appointment.provider?.licenseNumber?.trim() && <strong>Matrícula Profesional</strong>}
                {!appointment.provider?.licenseNumber?.trim() && !appointment.provider?.signatureUrl?.trim() && " y "}
                {!appointment.provider?.signatureUrl?.trim() && <strong>Firma Digital</strong>}{" "}
                en Mi Perfil para poder cerrar la consulta y firmar el Informe PDF. Podés guardar borradores mientras tanto.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="shrink-0 w-full sm:w-auto border-amber-500/50"
            onClick={() => router.push("/provider/profile")}
          >
            Completar en Mi Perfil
          </Button>
        </div>
      )}

      {!canEdit && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            Esta ficha está en modo solo lectura (turno cancelado/ausente o ventana de edición de 72 horas expirada).
          </span>
        </div>
      )}

      {appointment.modality === "VIRTUAL" && videoOpen && (
        <Card className="border-teal-600/40 overflow-hidden">
          <CardHeader className="py-3 bg-teal-500/10 border-b flex flex-wrap flex-row items-center justify-between gap-2">
            <CardTitle className="text-sm flex items-center gap-2 text-teal-700 dark:text-teal-300">
              <Video className="h-4 w-4" />
              Sala de Teleconsulta en Vivo (Whereby Embedded)
            </CardTitle>
            {videoRoomUrl && (
              <Button variant="outline" size="sm" asChild className="h-7 text-xs gap-1">
                <a href={videoRoomUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3 w-3" />
                  Abrir en pestaña aparte
                </a>
              </Button>
            )}
          </CardHeader>
          <CardContent className="p-0">
            {videoLoading ? (
              <div className="h-[360px] flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
                Conectando sala segura de Whereby...
              </div>
            ) : videoRoomUrl ? (
              <div className="w-full h-[460px] sm:h-[480px] bg-black">
                <iframe
                  src={videoRoomUrl}
                  title="Box de Teleconsulta TurnoSalud"
                  allow="camera; microphone; fullscreen; speaker; display-capture; autoplay"
                  className="w-full h-full border-0"
                />
              </div>
            ) : (
              <div className="p-5 text-sm text-amber-700 dark:text-amber-300 bg-amber-500/10">
                <p className="font-semibold mb-1">Whereby API no configurada todavía</p>
                <p className="text-xs">{videoNotice}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Columna izquierda: Ficha Clínica */}
        <div className="lg:col-span-8 space-y-6">
          {/* Signos Vitales (Opcional — colapsado por defecto en Teleconsulta) */}
          <Card>
            <CardHeader className="pb-3">
              <button
                type="button"
                onClick={() => setVitalsExpanded((v) => !v)}
                className="w-full flex items-center justify-between gap-2 text-left"
              >
                <div>
                  <CardTitle className="text-base flex flex-wrap items-center gap-2">
                    <HeartPulse className="h-4 w-4 text-primary" />
                    Signos Vitales
                    <Badge variant="outline" className="text-[11px] font-normal">
                      {appointment.modality === "VIRTUAL"
                        ? "Opcional en teleconsulta"
                        : "Opcional"}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="mt-1 text-xs">
                    {appointment.modality === "VIRTUAL"
                      ? "En modalidad virtual, completar solo si el paciente cuenta con medición propia (tensiómetro, termómetro u oxímetro)."
                      : "Registrá las mediciones tomadas durante el control en consultorio."}
                  </CardDescription>
                </div>
                {vitalsExpanded ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                )}
              </button>
            </CardHeader>
            {vitalsExpanded && (
              <CardContent className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Presión Arterial</Label>
                  <Input
                    disabled={!canEdit}
                    placeholder="120/80 mmHg"
                    value={vitalSigns.bloodPressure || ""}
                    onChange={(e) =>
                      setVitalSigns((v) => ({ ...v, bloodPressure: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Frec. Cardíaca</Label>
                  <Input
                    disabled={!canEdit}
                    placeholder="72 lpm"
                    value={vitalSigns.heartRate || ""}
                    onChange={(e) =>
                      setVitalSigns((v) => ({ ...v, heartRate: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Temperatura</Label>
                  <Input
                    disabled={!canEdit}
                    placeholder="36.6 °C"
                    value={vitalSigns.temperature || ""}
                    onChange={(e) =>
                      setVitalSigns((v) => ({ ...v, temperature: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Sat. O₂</Label>
                  <Input
                    disabled={!canEdit}
                    placeholder="98%"
                    value={vitalSigns.oxygenSaturation || ""}
                    onChange={(e) =>
                      setVitalSigns((v) => ({ ...v, oxygenSaturation: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Peso</Label>
                  <Input
                    disabled={!canEdit}
                    placeholder="70 kg"
                    value={vitalSigns.weight || ""}
                    onChange={(e) =>
                      setVitalSigns((v) => ({ ...v, weight: e.target.value }))
                    }
                  />
                </div>
              </CardContent>
            )}
          </Card>

          {/* Registro Clínico Principal */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Evolución y Diagnóstico
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Motivo de Consulta</Label>
                <Input
                  disabled={!canEdit}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ej. Control preventivo, cefalea persistente..."
                />
              </div>

              <div className="space-y-1.5">
                <Label>Anamnesis / Relato del Paciente</Label>
                <textarea
                  disabled={!canEdit}
                  rows={3}
                  value={anamnesis}
                  onChange={(e) => setAnamnesis(e.target.value)}
                  placeholder="Antecedentes, evolución de síntomas, factores asociados..."
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                />
              </div>

              <div className="space-y-1.5">
                <Label>
                  {appointment.modality === "VIRTUAL"
                    ? "Examen Físico / Observación Visual (opcional)"
                    : "Examen Físico (opcional)"}
                </Label>
                <textarea
                  disabled={!canEdit}
                  rows={2}
                  value={physicalExam}
                  onChange={(e) => setPhysicalExam(e.target.value)}
                  placeholder={
                    appointment.modality === "VIRTUAL"
                      ? "Observaciones visuales durante la videollamada (opcional)..."
                      : "Hallazgos al examen físico..."
                  }
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="font-semibold text-primary">
                  Diagnóstico Principal * (único campo obligatorio para finalizar)
                </Label>
                <Input
                  ref={diagnosisInputRef}
                  disabled={!canEdit}
                  value={diagnosis}
                  onChange={(e) => {
                    setDiagnosis(e.target.value);
                    if (diagnosisError && e.target.value.trim()) {
                      setDiagnosisError(false);
                    }
                  }}
                  className={diagnosisError ? "border-destructive ring-2 ring-destructive/40" : ""}
                  placeholder="Ej. Hipertensión arterial esencial controlada..."
                />
                {diagnosisError && (
                  <p className="text-xs font-medium text-destructive">
                    Completá el Diagnóstico Principal para poder finalizar la atención.
                  </p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Plan de Manejo / Tratamiento</Label>
                  <textarea
                    disabled={!canEdit}
                    rows={3}
                    value={treatment}
                    onChange={(e) => setTreatment(e.target.value)}
                    placeholder="Conducta terapéutica, estudios solicitados..."
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Indicaciones para el Paciente</Label>
                  <textarea
                    disabled={!canEdit}
                    rows={3}
                    value={indications}
                    onChange={(e) => setIndications(e.target.value)}
                    placeholder="Recomendaciones claras que aparecerán en el informe PDF..."
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Prescripciones / Medicación */}
          <Card>
            <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Pill className="h-4 w-4 text-primary shrink-0" />
                  Prescripción / Receta
                </CardTitle>
                <CardDescription>
                  Se incluirá automáticamente en el informe imprimible del paciente.
                </CardDescription>
              </div>
              {canEdit && (
                <Button variant="outline" size="sm" onClick={addPrescription} className="gap-1 w-full sm:w-auto shrink-0">
                  <Plus className="h-3.5 w-3.5" />
                  Agregar medicamento
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {prescriptions.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4 border border-dashed rounded-md">
                  Sin medicamentos prescriptos en esta consulta.
                </p>
              ) : (
                prescriptions.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid sm:grid-cols-12 gap-2 items-center rounded-md border p-2.5 bg-muted/20"
                  >
                    <Input
                      disabled={!canEdit}
                      className="sm:col-span-4 h-8 text-xs"
                      placeholder="Medicamento"
                      value={item.medication}
                      onChange={(e) => updatePrescription(idx, "medication", e.target.value)}
                    />
                    <Input
                      disabled={!canEdit}
                      className="sm:col-span-2 h-8 text-xs"
                      placeholder="Dosis"
                      value={item.dose || ""}
                      onChange={(e) => updatePrescription(idx, "dose", e.target.value)}
                    />
                    <Input
                      disabled={!canEdit}
                      className="sm:col-span-3 h-8 text-xs"
                      placeholder="Frecuencia"
                      value={item.frequency || ""}
                      onChange={(e) => updatePrescription(idx, "frequency", e.target.value)}
                    />
                    <Input
                      disabled={!canEdit}
                      className="sm:col-span-2 h-8 text-xs"
                      placeholder="Duración"
                      value={item.duration || ""}
                      onChange={(e) => updatePrescription(idx, "duration", e.target.value)}
                    />
                    {canEdit && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="sm:col-span-1 h-8 w-8 text-destructive"
                        onClick={() => removePrescription(idx)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Notas Privadas */}
          <Card className="border-amber-500/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0" />
                  Notas Privadas del Profesional
                </span>
                <Badge
                  variant="outline"
                  className="text-[11px] font-normal whitespace-nowrap shrink-0"
                >
                  Oculto para el paciente
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <textarea
                disabled={!canEdit}
                rows={2}
                value={privateNotes}
                onChange={(e) => setPrivateNotes(e.target.value)}
                placeholder="Anotaciones internas de seguimiento (nunca se muestran al paciente ni en el PDF)..."
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              />
            </CardContent>
          </Card>
        </div>

        {/* Columna derecha: Historial Longitudinal del Paciente */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base flex items-center gap-2">
                <History className="h-4 w-4 text-primary" />
                Historial del Paciente ({history.length})
              </CardTitle>
              <CardDescription>
                Atenciones previas registradas en TurnoSalud.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-3">
              {history.length === 0 ? (
                <div className="text-center py-6 text-xs text-muted-foreground space-y-2">
                  <User className="h-8 w-8 mx-auto opacity-40" />
                  <p>No hay fichas clínicas anteriores registradas para este paciente.</p>
                </div>
              ) : (
                history.map((entry) => {
                  const expanded = expandedHistoryId === entry.appointmentId;
                  const dt = DateTime.fromISO(entry.startAt).setLocale("es");
                  const rec = entry.clinicalRecord;

                  return (
                    <div
                      key={entry.appointmentId}
                      className="rounded-lg border overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHistoryId(expanded ? null : entry.appointmentId)
                        }
                        className="w-full p-3 text-left flex items-start justify-between gap-2 hover:bg-muted/40 transition-colors"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold text-primary">
                            {dt.toFormat("dd/MM/yyyy HH:mm")} hs
                          </p>
                          <p className="text-sm font-semibold">
                            {rec?.diagnosis || entry.service.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {entry.provider.displayName}
                            {entry.provider.specialty?.name
                              ? ` · ${entry.provider.specialty.name}`
                              : ""}
                          </p>
                        </div>
                        {expanded ? (
                          <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                        )}
                      </button>

                      {expanded && rec && (
                        <div className="px-3 pb-3 pt-2 border-t bg-muted/20 space-y-2 text-xs">
                          {rec.reason && (
                            <div>
                              <span className="font-semibold">Motivo: </span>
                              {rec.reason}
                            </div>
                          )}
                          {rec.anamnesis && (
                            <div>
                              <span className="font-semibold">Anamnesis: </span>
                              {rec.anamnesis}
                            </div>
                          )}
                          {rec.treatment && (
                            <div>
                              <span className="font-semibold">Tratamiento: </span>
                              {rec.treatment}
                            </div>
                          )}
                          {rec.indications && (
                            <div>
                              <span className="font-semibold">Indicaciones: </span>
                              {rec.indications}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ClinicalReportPrintDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        appointmentId={appointmentId}
      />
    </div>
  );
}
