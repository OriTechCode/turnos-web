import { ClientAppointments } from "@/components/appointments/ClientAppointments";

export default function MyAppointmentsPage() {
  return (
    <div className="max-w-4xl mx-auto py-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Mis Turnos</h1>
        <p className="text-muted-foreground mt-2">
          Revisa y gestiona tus próximos turnos.
        </p>
      </div>
      
      <ClientAppointments />
    </div>
  );
}