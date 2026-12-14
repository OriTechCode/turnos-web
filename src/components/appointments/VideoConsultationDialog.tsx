"use client";

import { useState, useEffect } from "react";
import { ensureMeetingRoom } from "@/lib/api/appointments";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Video, ExternalLink, AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface VideoConsultationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointmentId: string | null;
  title?: string;
  subtitle?: string;
}

export function VideoConsultationDialog({
  open,
  onOpenChange,
  appointmentId,
  title = "Sala de Teleconsulta",
  subtitle,
}: VideoConsultationDialogProps) {
  const [loading, setLoading] = useState(false);
  const [roomUrl, setRoomUrl] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !appointmentId) return;
    let cancelled = false;
    setLoading(true);
    setRoomUrl(null);
    setInfoMessage(null);

    ensureMeetingRoom(appointmentId)
      .then((res) => {
        if (cancelled) return;
        if (res.roomUrl) {
          setRoomUrl(res.roomUrl);
        } else {
          setInfoMessage(
            res.message ||
              "La sala de videollamada aún no está disponible.",
          );
        }
      })
      .catch((err: any) => {
        if (cancelled) return;
        const msg =
          err.response?.data?.message ||
          "No se pudo conectar con la sala de videollamada";
        setInfoMessage(msg);
        toast.error(msg);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, appointmentId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center justify-between gap-2 pr-8">
            <span className="flex items-center gap-2">
              <Video className="h-5 w-5 text-teal-600" />
              {title}
            </span>
            {roomUrl && (
              <Button variant="outline" size="sm" asChild className="gap-1.5">
                <a href={roomUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Abrir en nueva pestaña
                </a>
              </Button>
            )}
          </DialogTitle>
          {subtitle && <DialogDescription>{subtitle}</DialogDescription>}
        </DialogHeader>

        {loading ? (
          <div className="h-[340px] sm:h-[460px] flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm">Preparando sala segura de Whereby...</p>
          </div>
        ) : roomUrl ? (
          <div className="w-full h-[460px] sm:h-[520px] rounded-lg overflow-hidden border bg-black">
            <iframe
              src={roomUrl}
              title="Teleconsulta TurnoSalud"
              allow="camera; microphone; fullscreen; speaker; display-capture; autoplay"
              className="w-full h-full border-0"
            />
          </div>
        ) : (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-6 space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <p className="font-semibold text-foreground">
                  Sala de Whereby pendiente de configuración
                </p>
                <p className="text-muted-foreground">{infoMessage}</p>
                <ol className="list-decimal list-inside space-y-1 text-xs text-muted-foreground pt-1">
                  <li>
                    Creá una cuenta gratuita en{" "}
                    <a
                      href="https://whereby.com/information/embedded/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline"
                    >
                      whereby.com (Embedded Explore — 2.000 min/mes gratis)
                    </a>
                    .
                  </li>
                  <li>
                    Copiá tu API Key y pegala en <code>turnos-api/.env</code> como{" "}
                    <code>WHEREBY_API_KEY=&quot;tu_clave&quot;</code>.
                  </li>
                  <li>
                    Reiniciá el backend y volvé a hacer clic aquí para abrir la videollamada en vivo.
                  </li>
                </ol>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
