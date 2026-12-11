"use client";

import { useState, useEffect } from "react";
import { DateTime } from "luxon";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

export const CLIENT_CANCEL_REASONS = [
  { code: "PAT_PERSONAL", label: "Motivos personales" },
  { code: "PAT_SCHEDULE", label: "Conflicto de horarios" },
  { code: "BOOKING_ERROR", label: "Error en el agendamiento" },
  { code: "WEATHER", label: "Condiciones climáticas adversas" },
  { code: "OTHER", label: "Otro motivo" },
];

export const PROVIDER_CANCEL_REASONS = [
  { code: "PROV_BLOCK", label: "Bloqueo de agenda administrativo" },
  { code: "PROV_UNAVAILABLE", label: "Profesional no disponible por imprevisto" },
  { code: "BOOKING_ERROR", label: "Error en el agendamiento" },
  { code: "CONNECTION_ISSUE", label: "Problemas técnicos o de conexión" },
  { code: "OTHER", label: "Otro motivo" },
];

export const NO_SHOW_REASONS = [
  { code: "PAT_NO_SHOW", label: "Paciente no se presenta a la consulta" },
  { code: "CONNECTION_ISSUE", label: "Problemas técnicos o de conexión" },
  { code: "OTHER", label: "Otro motivo" },
];

interface CancelAppointmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode?: "CLIENT_CANCEL" | "PROVIDER_CANCEL" | "PROVIDER_NO_SHOW";
  appointmentSummary?: {
    title: string;
    subtitle?: string;
    startIso?: string;
    price?: number | null;
  };
  onConfirm: (payload: { reasonCode: string; reason?: string }) => Promise<void>;
}

export function CancelAppointmentDialog({
  open,
  onOpenChange,
  mode = "CLIENT_CANCEL",
  appointmentSummary,
  onConfirm,
}: CancelAppointmentDialogProps) {
  const reasons =
    mode === "PROVIDER_NO_SHOW"
      ? NO_SHOW_REASONS
      : mode === "PROVIDER_CANCEL"
        ? PROVIDER_CANCEL_REASONS
        : CLIENT_CANCEL_REASONS;

  const [step, setStep] = useState<1 | 2>(1);
  const [reasonCode, setReasonCode] = useState(reasons[0].code);
  const [customReason, setCustomReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(1);
      setReasonCode(reasons[0].code);
      setCustomReason("");
    }
  }, [open, mode]);

  const hoursUntilStart = appointmentSummary?.startIso
    ? DateTime.fromISO(appointmentSummary.startIso).diffNow("hours").hours
    : null;
  const isWithin24h = hoursUntilStart !== null && hoursUntilStart > 0 && hoursUntilStart < 24;
  const isNoShow = mode === "PROVIDER_NO_SHOW";

  const selectedLabel =
    reasons.find((r) => r.code === reasonCode)?.label ?? "Motivo personalizado";

  const canProceed =
    reasonCode !== "OTHER" || customReason.trim().length >= 5;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onConfirm({
        reasonCode,
        reason: customReason.trim() || undefined,
      });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isNoShow ? "Registrar Inasistencia (No-Show)" : "Cancelar Turno"}
          </DialogTitle>
          <DialogDescription>
            {step === 1
              ? "Seleccioná el motivo para dejar registro en el historial."
              : "Revisá los datos antes de confirmar esta acción irreversible."}
          </DialogDescription>
        </DialogHeader>

        {appointmentSummary && (
          <div className="rounded-lg border bg-muted/40 p-3 text-sm space-y-1">
            <p className="font-semibold text-foreground">{appointmentSummary.title}</p>
            {appointmentSummary.subtitle && (
              <p className="text-muted-foreground">{appointmentSummary.subtitle}</p>
            )}
            {appointmentSummary.startIso && (
              <p className="text-xs text-muted-foreground">
                {DateTime.fromISO(appointmentSummary.startIso)
                  .setLocale("es")
                  .toFormat("cccc dd/MM/yyyy 'a las' HH:mm")}
              </p>
            )}
          </div>
        )}

        {(isWithin24h || (appointmentSummary?.price && appointmentSummary.price > 0 && !isNoShow)) && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              {isWithin24h && (
                <p className="font-medium">
                  Este turno ocurre en menos de 24 horas. El horario se liberará automáticamente para otros pacientes.
                </p>
              )}
              {appointmentSummary?.price && appointmentSummary.price > 0 && !isNoShow && (
                <p className="mt-0.5">
                  Arancel asociado: ${appointmentSummary.price.toLocaleString("es-AR")}. Recordá revisar la política de cancelación.
                </p>
              )}
            </div>
          </div>
        )}

        {step === 1 ? (
          <div className="space-y-4 py-1">
            <div className="space-y-2">
              <Label>Motivo</Label>
              <div className="space-y-1.5">
                {reasons.map((r) => (
                  <label
                    key={r.code}
                    className={`flex items-center gap-2.5 p-2.5 rounded-md border text-sm cursor-pointer transition-colors ${
                      reasonCode === r.code
                        ? "border-primary bg-primary/5 font-medium"
                        : "hover:bg-muted/50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="cancelReason"
                      value={r.code}
                      checked={reasonCode === r.code}
                      onChange={() => setReasonCode(r.code)}
                      className="accent-primary"
                    />
                    <span>{r.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="custom-reason">
                Detalle adicional {reasonCode === "OTHER" ? "(obligatorio, mín. 5 caracteres)" : "(opcional)"}
              </Label>
              <textarea
                id="custom-reason"
                rows={2}
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Escribí una breve aclaración..."
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3 py-2 text-sm">
            <div className="flex items-start gap-2.5 rounded-lg border bg-muted/30 p-3">
              <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-xs uppercase font-semibold text-muted-foreground">Motivo registrado</p>
                <p className="font-medium mt-0.5">{selectedLabel}</p>
                {customReason.trim() && (
                  <p className="text-muted-foreground mt-1 italic">“{customReason.trim()}”</p>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {isNoShow
                ? "El turno quedará marcado como Ausente (No-Show) y no podrá volver a modificarse."
                : "El turno pasará a estado Cancelado y el horario quedará disponible nuevamente en la agenda."}
            </p>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          {step === 1 ? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Volver
              </Button>
              <Button
                variant={isNoShow ? "default" : "destructive"}
                disabled={!canProceed}
                onClick={() => setStep(2)}
              >
                Continuar
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setStep(1)} disabled={submitting}>
                Atrás
              </Button>
              <Button
                variant={isNoShow ? "default" : "destructive"}
                onClick={handleConfirm}
                disabled={submitting}
              >
                {submitting
                  ? "Procesando..."
                  : isNoShow
                    ? "Confirmar Inasistencia"
                    : "Confirmar Cancelación"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
