import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { CalendarCheck, ShieldCheck, Clock } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Navbar */}
      <header className="px-4 sm:px-6 h-16 flex items-center justify-between gap-2 border-b bg-background/95 backdrop-blur z-50 sticky top-0 supports-[backdrop-filter]:bg-background/60">
        <BrandLogo size="md" />
        <nav className="flex items-center gap-2 sm:gap-4 shrink-0">
          <Link href="/login" className="text-xs sm:text-sm font-medium hover:text-primary transition-colors">
            Iniciar sesión
          </Link>
          <Button size="sm" className="sm:h-10 sm:px-4" asChild>
            <Link href="/login">Comenzar</Link>
          </Button>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="px-4 sm:px-6 py-14 sm:py-24 md:py-32 lg:py-40 text-center max-w-5xl mx-auto flex flex-col items-center justify-center space-y-6 sm:space-y-8">
          <div className="space-y-4">
            <h1 className="text-3xl sm:text-4xl md:text-6xl font-extrabold tracking-tight text-foreground leading-tight">
              Gestión médica inteligente <br className="hidden md:inline" />
              <span className="bg-gradient-to-r from-indigo-600 to-teal-600 dark:from-indigo-400 dark:to-teal-400 bg-clip-text text-transparent">
                simplificada para vos
              </span>
            </h1>
            <p className="text-base sm:text-xl text-muted-foreground max-w-2xl mx-auto">
              Plataforma integral para reservas, historias clínicas y gestión de tu consultorio. Optimiza tu tiempo y mejora la experiencia de tus pacientes.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <Button size="lg" className="w-full sm:w-auto text-lg h-12 px-8" asChild>
              <Link href="/login">Reservar Turno</Link>
            </Button>
            <Button size="lg" variant="outline" className="w-full sm:w-auto text-lg h-12 px-8" asChild>
              <Link href="/login">Soy Profesional</Link>
            </Button>
          </div>
        </section>

        {/* Features Section */}
        <section className="bg-muted/50 py-14 sm:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-10 sm:mb-16 space-y-3 sm:space-y-4">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">Todo lo que necesitas</h2>
              <p className="text-base sm:text-lg text-muted-foreground">Diseñado pensando en pacientes y profesionales de la salud.</p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8">
              <div className="bg-card p-6 rounded-xl border shadow-sm flex flex-col items-center text-center space-y-4">
                <div className="p-3 bg-primary/10 text-primary rounded-full">
                  <CalendarCheck className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold">Agendamiento Fácil</h3>
                <p className="text-muted-foreground">Reserva turnos 24/7 con confirmación inmediata y recordatorios automáticos.</p>
              </div>
              
              <div className="bg-card p-6 rounded-xl border shadow-sm flex flex-col items-center text-center space-y-4">
                <div className="p-3 bg-primary/10 text-primary rounded-full">
                  <Clock className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold">Gestión de Tiempo</h3>
                <p className="text-muted-foreground">Reglas de disponibilidad flexibles, bloqueos y control total de tu agenda.</p>
              </div>
              
              <div className="bg-card p-6 rounded-xl border shadow-sm flex flex-col items-center text-center space-y-4">
                <div className="p-3 bg-primary/10 text-primary rounded-full">
                  <ShieldCheck className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-semibold">Seguro y Confiable</h3>
                <p className="text-muted-foreground">Datos protegidos con los más altos estándares de seguridad y privacidad.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-12 bg-background">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <BrandLogo size="sm" />
          <p>© 2026 TurnoSalud. Todos los derechos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
