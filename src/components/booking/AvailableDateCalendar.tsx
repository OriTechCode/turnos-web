"use client";

import { useEffect, useMemo, useState } from "react";
import { DateTime } from "luxon";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AvailableDayItem } from "@/lib/api/slots";

const WEEKDAY_HEADERS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const DAY_NAMES_BY_INDEX = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

export function formatWorkingDays(workingDays: number[]): string {
  if (!workingDays || workingDays.length === 0) return "";
  // Ordenar Lunes..Sábado, Domingo al final
  const sorted = [...workingDays].sort((a, b) => {
    const wa = a === 0 ? 7 : a;
    const wb = b === 0 ? 7 : b;
    return wa - wb;
  });
  const names = sorted.map((d) => DAY_NAMES_BY_INDEX[d]).filter(Boolean);
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}`;
}

interface AvailableDateCalendarProps {
  availableDays: AvailableDayItem[];
  workingDays: number[];
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
  loading?: boolean;
  compact?: boolean;
}

export function AvailableDateCalendar({
  availableDays,
  workingDays,
  selectedDate,
  onSelectDate,
  loading = false,
  compact = false,
}: AvailableDateCalendarProps) {
  const today = useMemo(() => DateTime.local().startOf("day"), []);
  const todayStr = today.toFormat("yyyy-MM-dd");

  const availableMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of availableDays) {
      map.set(item.date, item.availableSlots);
    }
    return map;
  }, [availableDays]);

  const [viewMonth, setViewMonth] = useState<DateTime>(() => {
    const initial = selectedDate ? DateTime.fromISO(selectedDate) : today;
    return (initial.isValid ? initial : today).startOf("month");
  });

  // Sincronizar el mes visible si selectedDate cambia a otro mes (ej. auto-salto al primer día libre)
  useEffect(() => {
    if (!selectedDate) return;
    const parsed = DateTime.fromISO(selectedDate);
    if (parsed.isValid) {
      setViewMonth((prev) =>
        prev.year === parsed.year && prev.month === parsed.month
          ? prev
          : parsed.startOf("month"),
      );
    }
  }, [selectedDate]);

  const minMonth = today.startOf("month");
  const maxMonth = today.plus({ days: 65 }).startOf("month");
  const canGoPrev = viewMonth > minMonth;
  const canGoNext = viewMonth < maxMonth;

  const calendarCells = useMemo(() => {
    const startOfMonth = viewMonth.startOf("month");
    const daysInMonth = viewMonth.daysInMonth ?? 30;
    // Luxon weekday: 1=Lun .. 7=Dom -> offset 0..6
    const leadingBlanks = startOfMonth.weekday - 1;
    const cells: Array<DateTime | null> = [];
    for (let i = 0; i < leadingBlanks; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(startOfMonth.set({ day: d }));
    }
    return cells;
  }, [viewMonth]);

  const monthLabel = useMemo(() => {
    const raw = viewMonth.setLocale("es").toFormat("LLLL yyyy");
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [viewMonth]);

  const workingDaysText = useMemo(
    () => formatWorkingDays(workingDays),
    [workingDays],
  );

  return (
    <div className="rounded-lg border bg-background/60 p-3 sm:p-4 space-y-3">
      {/* Cabecera del mes */}
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          disabled={!canGoPrev || loading}
          onClick={() => setViewMonth((m) => m.minus({ months: 1 }))}
          aria-label="Mes anterior"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <div className="flex items-center gap-1.5 text-sm font-semibold">
          <CalendarDays className="h-4 w-4 text-primary" />
          <span>{monthLabel}</span>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          disabled={!canGoNext || loading}
          onClick={() => setViewMonth((m) => m.plus({ months: 1 }))}
          aria-label="Mes siguiente"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Días de la semana */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAY_HEADERS.map((w) => (
          <div
            key={w}
            className="text-[11px] font-medium uppercase text-muted-foreground py-1"
          >
            {w}
          </div>
        ))}
      </div>

      {/* Grilla de días */}
      {loading ? (
        <div className="py-10 text-center text-xs text-muted-foreground">
          Consultando agenda disponible...
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((day, idx) => {
            if (!day) {
              return <div key={`blank-${idx}`} className={compact ? "h-9" : "h-10"} />;
            }

            const iso = day.toFormat("yyyy-MM-dd");
            const slotsCount = availableMap.get(iso) ?? 0;
            const isAvailable = slotsCount > 0;
            const isSelected = selectedDate === iso;
            const isToday = iso === todayStr;

            return (
              <button
                key={iso}
                type="button"
                disabled={!isAvailable}
                onClick={() => isAvailable && onSelectDate(iso)}
                title={
                  isAvailable
                    ? `${slotsCount} ${slotsCount === 1 ? "horario disponible" : "horarios disponibles"}`
                    : "Sin horarios disponibles"
                }
                className={`relative flex flex-col items-center justify-center rounded-md text-xs sm:text-sm transition-all ${
                  compact ? "h-9" : "h-10"
                } ${
                  isSelected
                    ? "bg-primary text-primary-foreground font-bold shadow-sm ring-2 ring-primary/40"
                    : isAvailable
                      ? "bg-primary/10 text-foreground font-medium border border-primary/30 hover:bg-primary/20 cursor-pointer"
                      : "text-muted-foreground/35 cursor-not-allowed"
                } ${isToday && !isSelected ? "ring-1 ring-muted-foreground/50" : ""}`}
              >
                <span>{day.day}</span>
                {isAvailable && (
                  <span
                    className={`h-1 w-1 rounded-full mt-0.5 ${
                      isSelected ? "bg-primary-foreground" : "bg-emerald-400"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Leyenda y días reales de atención */}
      <div className="pt-2 border-t space-y-1.5 text-[11px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Día con horarios
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-muted-foreground/35" />
            Sin atención o completo
          </span>
        </div>
        {workingDaysText && (
          <p className="text-foreground/80">
            Atiende: <span className="font-medium">{workingDaysText}</span>
          </p>
        )}
      </div>
    </div>
  );
}
