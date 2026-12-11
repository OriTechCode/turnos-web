import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/auth/auth.store";
import {
  CalendarDays,
  Users,
  Settings,
  LayoutDashboard,
  Clock,
  BriefcaseMedical,
  CalendarClock,
  UserCircle,
} from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();
  const me = useAuthStore((s) => s.me);

  if (!me) return null;

  const links =
    me.role === "PROVIDER"
      ? [
          { href: "/provider/agenda", label: "Agenda", icon: CalendarDays },
          { href: "/provider/services", label: "Mis Servicios", icon: BriefcaseMedical },
          { href: "/provider/availability", label: "Disponibilidad", icon: CalendarClock },
          { href: "/provider/profile", label: "Mi Perfil", icon: Settings },
        ]
      : me.role === "CLIENT"
        ? [
            { href: "/client/booking", label: "Reservar Turno", icon: CalendarDays },
            { href: "/client/appointments", label: "Mis Turnos", icon: Clock },
            { href: "/client/profile", label: "Mi Perfil", icon: UserCircle },
          ]
        : [
            { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
            { href: "/admin/providers", label: "Profesionales", icon: Users },
          ];

  return (
    <aside className="w-64 border-r bg-card min-h-[calc(100vh-64px)] flex flex-col shrink-0 print:hidden">
      <div className="flex-1 py-6 px-4 space-y-1.5">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname.startsWith(link.href);

          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {link.label}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
