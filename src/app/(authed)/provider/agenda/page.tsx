import { ProviderAgenda } from "@/components/agenda/ProviderAgenda";

export default function AgendaPage() {
  return (
    <div className="max-w-6xl mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Mi Agenda</h1>
        <p className="text-muted-foreground mt-2">
          Gestiona tus turnos y visualiza tu calendario.
        </p>
      </div>
      
      <ProviderAgenda />
    </div>
  );
}