"use client";

import { useState, useEffect, useMemo } from "react";
import { DateTime } from "luxon";
import { listMyNotifications, type NotificationItem } from "@/lib/api/notifications";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Bell, CalendarCheck, CalendarX, RefreshCw, Clock } from "lucide-react";

const STORAGE_KEY = "turnosalud_notifications_last_seen";

export function NotificationsBell() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const [lastSeenIso, setLastSeenIso] = useState<string | null>(null);

  const loadNotifications = async () => {
    try {
      const data = await listMyNotifications();
      setItems(data);
    } catch {
      // Silencioso en barra superior
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      setLastSeenIso(window.localStorage.getItem(STORAGE_KEY));
    }
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, []);

  const unreadCount = useMemo(() => {
    if (!lastSeenIso) return items.length;
    const seenMs = DateTime.fromISO(lastSeenIso).toMillis();
    return items.filter((i) => DateTime.fromISO(i.sentAt).toMillis() > seenMs).length;
  }, [items, lastSeenIso]);

  const handleOpen = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      loadNotifications();
      const nowIso = DateTime.now().toISO();
      if (nowIso && typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, nowIso);
        setLastSeenIso(nowIso);
      }
    }
  };

  const renderIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "APPOINTMENT_CREATED":
        return <CalendarCheck className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />;
      case "APPOINTMENT_CANCELLED":
        return <CalendarX className="h-4 w-4 text-destructive shrink-0 mt-0.5" />;
      case "APPOINTMENT_RESCHEDULED":
        return <RefreshCw className="h-4 w-4 text-primary shrink-0 mt-0.5" />;
      default:
        return <Clock className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />;
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="icon"
        className="relative"
        onClick={() => handleOpen(true)}
        title="Notificaciones"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Button>

      <Dialog open={open} onOpenChange={handleOpen}>
        <DialogContent className="sm:max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              Actividad y Notificaciones
            </DialogTitle>
            <DialogDescription>
              Últimos avisos de confirmaciones, reagendamientos y cancelaciones.
            </DialogDescription>
          </DialogHeader>

          {items.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No hay notificaciones recientes.
            </div>
          ) : (
            <div className="space-y-2.5">
              {items.map((n) => (
                <div
                  key={n.id}
                  className="flex items-start gap-3 rounded-lg border p-3 text-sm bg-muted/20"
                >
                  {renderIcon(n.type)}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium leading-snug">{n.subject}</p>
                    <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                      <span>
                        {DateTime.fromISO(n.sentAt)
                          .setLocale("es")
                          .toFormat("dd/MM/yyyy HH:mm")}
                      </span>
                      <Badge variant="outline" className="text-[10px] py-0">
                        {n.type.replace("APPOINTMENT_", "")}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
