"use client";

import { useState, useEffect } from "react";
import { DateTime } from "luxon";
import {
  getClinicalRecordByAppointment,
  type ClinicalRecordResponse,
} from "@/lib/api/clinicalRecords";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Printer, HeartPulse, Pill, Stethoscope } from "lucide-react";
import { toast } from "sonner";

interface ClinicalReportPrintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointmentId: string | null;
}

function escapeHtml(input?: string | null) {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function ClinicalReportPrintDialog({
  open,
  onOpenChange,
  appointmentId,
}: ClinicalReportPrintDialogProps) {
  const [data, setData] = useState<ClinicalRecordResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !appointmentId) return;
    let cancelled = false;
    setLoading(true);

    getClinicalRecordByAppointment(appointmentId)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch(() => {
        if (!cancelled) toast.error("No se pudo cargar el informe médico");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, appointmentId]);

  const handlePrintPdf = () => {
    if (!data || !data.clinicalRecord) return;
    const { appointment, clinicalRecord } = data;
    const localDt = DateTime.fromISO(appointment.startAt)
      .setZone(appointment.provider?.timeZone || "America/Argentina/Mendoza")
      .setLocale("es");

    const clientName = appointment.client?.clientProfile
      ? `${appointment.client.clientProfile.firstName} ${appointment.client.clientProfile.lastName}`.trim()
      : appointment.client?.email || "-";

    const vitals = clinicalRecord.vitalSigns || {};
    const vitalItems = [
      vitals.bloodPressure ? `Presión Arterial: ${escapeHtml(vitals.bloodPressure)}` : "",
      vitals.heartRate ? `Frec. Cardíaca: ${escapeHtml(vitals.heartRate)}` : "",
      vitals.temperature ? `Temperatura: ${escapeHtml(vitals.temperature)}` : "",
      vitals.oxygenSaturation ? `Sat. O₂: ${escapeHtml(vitals.oxygenSaturation)}` : "",
      vitals.weight ? `Peso: ${escapeHtml(vitals.weight)}` : "",
    ].filter(Boolean);

    const prescriptions = Array.isArray(clinicalRecord.prescriptions)
      ? clinicalRecord.prescriptions
      : [];

    const providerSubtitle = [
      appointment.provider?.specialty?.name,
      appointment.provider?.licenseNumber,
    ]
      .filter(Boolean)
      .join(" · ");

    const rawSig = appointment.provider?.signatureUrl || "";
    const isSafeSignature = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(
      rawSig,
    );
    const signatureImgHtml = isSafeSignature
      ? `<img src="${rawSig}" alt="Firma del profesional" style="max-height:70px;max-width:220px;object-fit:contain;display:block;margin:0 auto 6px auto;" />`
      : `<div style="height:44px;"></div>`;

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Informe Médico — TurnoSalud</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; margin: 0; padding: 32px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #4f46e5; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 24px; font-weight: 800; color: #4f46e5; }
    .meta { text-align: right; font-size: 13px; color: #475569; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px; font-size: 13px; }
    .section { margin-bottom: 18px; }
    .section h3 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; color: #4f46e5; margin: 0 0 6px 0; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    .section p { margin: 0; font-size: 14px; white-space: pre-wrap; }
    .vitals { display: flex; flex-wrap: wrap; gap: 8px; }
    .vital-chip { background: #eef2ff; color: #3730a3; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
    th { background: #f1f5f9; font-weight: 600; }
    .footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 12px; color: #64748b; }
    .signature { text-align: center; min-width: 220px; border-top: 1px solid #0f172a; padding-top: 6px; color: #0f172a; font-weight: 600; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <div style="display:flex;align-items:center;gap:12px;">
      <svg xmlns="http://www.w3.org/2000/svg" width="42" height="42" viewBox="0 0 64 64" fill="none">
        <rect x="2" y="2" width="60" height="60" rx="15" fill="#4F46E5"/>
        <rect x="13" y="15" width="38" height="36" rx="7" fill="#FFFFFF"/>
        <path d="M13 22C13 18.134 16.134 15 20 15H44C47.866 15 51 18.134 51 22V25H13V22Z" fill="#0D9488"/>
        <rect x="20" y="10" width="5" height="9" rx="2.5" fill="#FFFFFF" stroke="#4F46E5" stroke-width="1.5"/>
        <rect x="39" y="10" width="5" height="9" rx="2.5" fill="#FFFFFF" stroke="#4F46E5" stroke-width="1.5"/>
        <path d="M29 29H35V35H41V41H35V47H29V41H23V35H29V29Z" fill="#4F46E5"/>
        <path d="M13 38H25L28 33L32 43L35.5 36L38 38H51" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <div>
        <div class="brand" style="color:#0f172a;">Turno<span style="color:#4f46e5;">Salud</span></div>
        <div style="font-size: 13px; color: #475569;">Informe de Atención Clínica</div>
      </div>
    </div>
    <div class="meta">
      <div><strong>Fecha:</strong> ${escapeHtml(localDt.toFormat("dd/MM/yyyy HH:mm"))}</div>
      <div><strong>N° Atención:</strong> ${escapeHtml(appointment.id.slice(0, 8).toUpperCase())}</div>
    </div>
  </div>

  <div class="grid">
    <div>
      <div style="font-weight: 700; margin-bottom: 4px;">Datos del Paciente</div>
      <div>Nombre: ${escapeHtml(clientName)}</div>
      <div>DNI: ${escapeHtml(appointment.client?.clientProfile?.document || "No registrado")}</div>
      <div>Email: ${escapeHtml(appointment.client?.email)}</div>
    </div>
    <div>
      <div style="font-weight: 700; margin-bottom: 4px;">Profesional Tratante</div>
      <div>${escapeHtml(appointment.provider?.displayName)}</div>
      <div>Especialidad: ${escapeHtml(appointment.provider?.specialty?.name || "General")}</div>
      ${appointment.provider?.licenseNumber ? `<div>Matrícula: ${escapeHtml(appointment.provider.licenseNumber)}</div>` : ""}
      <div>Servicio: ${escapeHtml(appointment.service?.name)}</div>
    </div>
  </div>

  ${vitalItems.length > 0 ? `<div class="section"><h3>Signos Vitales</h3><div class="vitals">${vitalItems.map((v) => `<span class="vital-chip">${v}</span>`).join("")}</div></div>` : ""}
  ${clinicalRecord.reason ? `<div class="section"><h3>Motivo de Consulta</h3><p>${escapeHtml(clinicalRecord.reason)}</p></div>` : ""}
  ${clinicalRecord.anamnesis ? `<div class="section"><h3>Anamnesis</h3><p>${escapeHtml(clinicalRecord.anamnesis)}</p></div>` : ""}
  ${clinicalRecord.physicalExam ? `<div class="section"><h3>Examen Físico</h3><p>${escapeHtml(clinicalRecord.physicalExam)}</p></div>` : ""}
  ${clinicalRecord.diagnosis ? `<div class="section"><h3>Diagnóstico</h3><p><strong>${escapeHtml(clinicalRecord.diagnosis)}</strong></p></div>` : ""}
  ${clinicalRecord.treatment ? `<div class="section"><h3>Plan de Manejo / Tratamiento</h3><p>${escapeHtml(clinicalRecord.treatment)}</p></div>` : ""}
  ${clinicalRecord.indications ? `<div class="section"><h3>Indicaciones para el Paciente</h3><p>${escapeHtml(clinicalRecord.indications)}</p></div>` : ""}
  ${
    prescriptions.length > 0
      ? `<div class="section"><h3>Prescripción / Receta</h3><table><thead><tr><th>Medicamento</th><th>Dosis</th><th>Frecuencia</th><th>Duración</th></tr></thead><tbody>${prescriptions
          .map(
            (p) =>
              `<tr><td>${escapeHtml(p.medication)}</td><td>${escapeHtml(p.dose || "-")}</td><td>${escapeHtml(p.frequency || "-")}</td><td>${escapeHtml(p.duration || "-")}</td></tr>`,
          )
          .join("")}</tbody></table></div>`
      : ""
  }

  <div class="footer" style="align-items:flex-end;">
    <div>Documento generado electrónicamente por TurnoSalud.</div>
    <div style="text-align:center;min-width:220px;">
      ${signatureImgHtml}
      <div class="signature">${escapeHtml(appointment.provider?.displayName)}<br/><span style="font-weight:400;font-size:11px;">${escapeHtml(providerSubtitle)}</span></div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

    const printWin = window.open("", "_blank", "width=900,height=750");
    if (!printWin) {
      toast.error("Habilitá las ventanas emergentes para descargar el PDF");
      return;
    }
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

  const record = data?.clinicalRecord;
  const appt = data?.appointment;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Informe de Atención Médica
          </DialogTitle>
          <DialogDescription>
            Resumen clínico oficial de la consulta. Podés guardarlo como PDF o imprimirlo.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-10 text-center text-muted-foreground">Cargando informe clínico...</div>
        ) : !record || !appt ? (
          <div className="py-10 text-center text-muted-foreground">
            Esta consulta aún no tiene una ficha clínica registrada.
          </div>
        ) : (
          <div className="space-y-5 text-sm">
            <div className="grid sm:grid-cols-2 gap-3 rounded-lg border bg-muted/40 p-4">
              <div>
                <p className="text-xs uppercase font-semibold text-muted-foreground">Profesional</p>
                <p className="font-semibold text-base">{appt.provider.displayName}</p>
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  {appt.provider.specialty?.name && (
                    <Badge variant="secondary">{appt.provider.specialty.name}</Badge>
                  )}
                  {appt.provider.licenseNumber && (
                    <Badge variant="outline" className="text-xs">
                      {appt.provider.licenseNumber}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="sm:text-right">
                <p className="text-xs uppercase font-semibold text-muted-foreground">Consulta</p>
                <p className="font-medium">{appt.service.name}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {DateTime.fromISO(appt.startAt).setLocale("es").toFormat("dd/MM/yyyy 'a las' HH:mm")}
                </p>
              </div>
            </div>

            {record.vitalSigns && Object.values(record.vitalSigns).some(Boolean) && (
              <div className="space-y-2">
                <h4 className="font-semibold flex items-center gap-1.5 text-primary">
                  <HeartPulse className="h-4 w-4" /> Signos Vitales
                </h4>
                <div className="flex flex-wrap gap-2">
                  {record.vitalSigns.bloodPressure && (
                    <Badge variant="outline">PA: {record.vitalSigns.bloodPressure}</Badge>
                  )}
                  {record.vitalSigns.heartRate && (
                    <Badge variant="outline">FC: {record.vitalSigns.heartRate}</Badge>
                  )}
                  {record.vitalSigns.temperature && (
                    <Badge variant="outline">Temp: {record.vitalSigns.temperature}</Badge>
                  )}
                  {record.vitalSigns.oxygenSaturation && (
                    <Badge variant="outline">SpO₂: {record.vitalSigns.oxygenSaturation}</Badge>
                  )}
                  {record.vitalSigns.weight && (
                    <Badge variant="outline">Peso: {record.vitalSigns.weight}</Badge>
                  )}
                </div>
              </div>
            )}

            {record.diagnosis && (
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-3.5">
                <p className="text-xs uppercase font-semibold text-primary flex items-center gap-1">
                  <Stethoscope className="h-3.5 w-3.5" /> Diagnóstico
                </p>
                <p className="font-semibold text-base mt-1">{record.diagnosis}</p>
              </div>
            )}

            {record.reason && (
              <div>
                <h4 className="text-xs uppercase font-semibold text-muted-foreground mb-1">
                  Motivo de Consulta
                </h4>
                <p className="whitespace-pre-wrap">{record.reason}</p>
              </div>
            )}

            {record.treatment && (
              <div>
                <h4 className="text-xs uppercase font-semibold text-muted-foreground mb-1">
                  Plan de Manejo / Tratamiento
                </h4>
                <p className="whitespace-pre-wrap">{record.treatment}</p>
              </div>
            )}

            {record.indications && (
              <div className="rounded-lg border bg-muted/30 p-3.5">
                <h4 className="text-xs uppercase font-semibold text-muted-foreground mb-1">
                  Indicaciones para el Paciente
                </h4>
                <p className="whitespace-pre-wrap">{record.indications}</p>
              </div>
            )}

            {Array.isArray(record.prescriptions) && record.prescriptions.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-semibold flex items-center gap-1.5 text-primary">
                  <Pill className="h-4 w-4" /> Medicación / Receta
                </h4>
                <div className="rounded-md border overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-2 font-semibold">Medicamento</th>
                        <th className="text-left p-2 font-semibold">Dosis</th>
                        <th className="text-left p-2 font-semibold">Frecuencia</th>
                        <th className="text-left p-2 font-semibold">Duración</th>
                      </tr>
                    </thead>
                    <tbody>
                      {record.prescriptions.map((p, idx) => (
                        <tr key={idx} className="border-t">
                          <td className="p-2 font-medium">{p.medication}</td>
                          <td className="p-2">{p.dose || "-"}</td>
                          <td className="p-2">{p.frequency || "-"}</td>
                          <td className="p-2">{p.duration || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {appt.provider.signatureUrl && (
              <div className="pt-3 border-t flex justify-end">
                <div className="text-center">
                  <div className="bg-white rounded-md p-2 inline-block border">
                    <img
                      src={appt.provider.signatureUrl}
                      alt="Firma del profesional"
                      className="max-h-14 max-w-[180px] object-contain"
                    />
                  </div>
                  <p className="text-xs font-semibold mt-1">{appt.provider.displayName}</p>
                  {appt.provider.licenseNumber && (
                    <p className="text-[11px] text-muted-foreground">
                      {appt.provider.licenseNumber}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          {record && (
            <Button onClick={handlePrintPdf} className="gap-2">
              <Printer className="h-4 w-4" />
              Descargar / Imprimir PDF
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
