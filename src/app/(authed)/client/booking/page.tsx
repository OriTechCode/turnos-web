import { BookingWizard } from "@/components/booking/BookingWizard";

export default function BookingPage() {
  return (
    <div className="max-w-4xl mx-auto py-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Reservar un Turno</h1>
        <p className="text-muted-foreground mt-2">
          Sigue los pasos para agendar tu próxima consulta.
        </p>
      </div>
      
      <BookingWizard />
    </div>
  );
}