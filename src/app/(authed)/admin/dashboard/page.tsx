"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getAdminSummary,
  downloadAppointmentsExport,
  type AdminSummary,
} from "@/lib/api/analytics";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { DateTime } from "luxon";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  Users,
  CalendarDays,
  Activity,
  DollarSign,
  Download,
  Filter,
  AlertCircle,
} from "lucide-react";

const COLORS = {
  CONFIRMED: "#4f46e5",
  COMPLETED: "#16a34a",
  CANCELLED: "#ef4444",
  NO_SHOW: "#f97316",
};

const LABELS: Record<string, string> = {
  CONFIRMED: "Confirmados",
  COMPLETED: "Completados",
  CANCELLED: "Cancelados",
  NO_SHOW: "Ausentes",
};

export default function DashboardPage() {
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [exportStatus, setExportStatus] = useState("ALL");
  const [exporting, setExporting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminSummary({
        from: fromDate || undefined,
        to: toDate || undefined,
      });
      setSummary(data);
    } catch {
      toast.error("Error al cargar métricas");
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExport = async (format: "csv" | "xlsx") => {
    setExporting(true);
    try {
      await downloadAppointmentsExport({
        format,
        from: fromDate || undefined,
        to: toDate || undefined,
        status: exportStatus !== "ALL" ? exportStatus : undefined,
        tz: DateTime.local().zoneName || "America/Argentina/Mendoza",
      });
      toast.success(`Reporte descargado en formato ${format.toUpperCase()}`);
    } catch {
      toast.error("Error al exportar el reporte");
    } finally {
      setExporting(false);
    }
  };

  if (loading && !summary) {
    return <div className="py-12 text-center text-muted-foreground">Cargando dashboard...</div>;
  }
  if (!summary) {
    return (
      <div className="py-12 text-center text-destructive">
        No se pudieron cargar los datos
      </div>
    );
  }

  const statusCounts = summary.byStatus ?? {
    CONFIRMED: (summary as any).confirmed ?? 0,
    COMPLETED: (summary as any).completed ?? 0,
    CANCELLED: (summary as any).cancelled ?? 0,
    NO_SHOW: (summary as any).noShow ?? 0,
  };

  const pieData = Object.entries(statusCounts).map(([status, count]) => ({
    key: status,
    name: LABELS[status] || status,
    value: Number(count) || 0,
  }));

  return (
    <div className="max-w-7xl mx-auto py-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard General</h1>
          <p className="text-muted-foreground mt-1">
            Métricas, estadísticas operativas y exportación de reportes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={exporting}
            onClick={() => handleExport("csv")}
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </Button>
          <Button
            size="sm"
            className="gap-1.5"
            disabled={exporting}
            onClick={() => handleExport("xlsx")}
          >
            <Download className="h-4 w-4" />
            Exportar Excel (.xlsx)
          </Button>
        </div>
      </div>

      {/* Barra de filtros para métricas y exportación */}
      <Card>
        <CardContent className="p-4 grid grid-cols-1 sm:flex sm:flex-wrap items-end gap-3 sm:gap-4">
          <div className="space-y-1">
            <Label className="text-xs flex items-center gap-1">
              <Filter className="h-3 w-3" /> Desde
            </Label>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-9 w-full sm:w-40 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Hasta</Label>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-9 w-full sm:w-40 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Estado (para exportar)</Label>
            <select
              value={exportStatus}
              onChange={(e) => setExportStatus(e.target.value)}
              className="flex h-9 w-full sm:w-auto rounded-md border border-input bg-background px-3 py-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">Todos los estados</option>
              <option value="CONFIRMED">Confirmados</option>
              <option value="COMPLETED">Completados</option>
              <option value="CANCELLED">Cancelados</option>
              <option value="NO_SHOW">Ausentes</option>
            </select>
          </div>
          {(fromDate || toDate || exportStatus !== "ALL") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setFromDate("");
                setToDate("");
                setExportStatus("ALL");
              }}
            >
              Limpiar filtros
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Tarjetas KPI */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="p-3.5 bg-primary/10 rounded-full text-primary">
              <CalendarDays className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Turnos</p>
              <p className="text-3xl font-bold">
                {summary.totalAppointments ?? summary.total ?? 0}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="p-3.5 bg-blue-500/10 rounded-full text-blue-500">
              <Activity className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Profesionales Activos
              </p>
              <p className="text-3xl font-bold">{summary.totalProviders ?? 0}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="p-3.5 bg-green-500/10 rounded-full text-green-500">
              <Users className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Pacientes Registrados
              </p>
              <p className="text-3xl font-bold">{summary.totalClients ?? 0}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="p-3.5 bg-amber-500/10 rounded-full text-amber-500">
              <DollarSign className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Facturación Estimada
              </p>
              <p className="text-2xl font-bold">
                ${(summary.totalRevenue ?? 0).toLocaleString("es-AR")}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos Recharts */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Estado de los Turnos</CardTitle>
            <CardDescription>
              Distribución de turnos confirmados, completados, cancelados y ausentes.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[entry.key as keyof typeof COLORS] || "#cccccc"}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Comparativa de Estados</CardTitle>
            <CardDescription>Volumen absoluto por estado de turno.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pieData} margin={{ top: 16, right: 12, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {pieData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[entry.key as keyof typeof COLORS] || "#cccccc"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Desglose de motivos de cancelación / ausencia */}
      {summary.cancellationReasons && summary.cancellationReasons.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Motivos de Cancelación e Inasistencia
            </CardTitle>
            <CardDescription>
              Tasa de cancelación: {(summary.cancellationRate ?? 0).toFixed(1)}% · Tasa de ausentismo:{" "}
              {(summary.noShowRate ?? 0).toFixed(1)}%
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {summary.cancellationReasons.map((item) => (
                <div
                  key={item.reason}
                  className="flex items-center justify-between rounded-md border px-3.5 py-2.5 text-sm"
                >
                  <span>{item.reason}</span>
                  <Badge variant="secondary">{item.count}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
