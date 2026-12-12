"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/auth/auth.store";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import {
  CalendarDays,
  Users,
  Settings,
  LayoutDashboard,
  Clock,
  BriefcaseMedical,
  CalendarClock,
  UserCircle,
  X,
  LogOut,
} from "lucide-react";

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const me = useAuthStore((s) => s.me);
  const logout = useAuthStore((s) => s.logout);

  if (!me) return null;

  const roleLabel =
    me.role === "ADMIN"
      ? "Administrador"
      : me.role === "PROVIDER"
        ? "Profesional"
        : "Paciente";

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

  const renderLinks = (closeOnClick = false) =>
    links.map((link) => {
      const Icon = link.icon;
      const isActive = pathname.startsWith(link.href);

      return (
        <Link
          key={link.href}
          href={link.href}
          onClick={() => {
            if (closeOnClick && onClose) onClose();
          }}
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
            isActive
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <Icon className="h-4 w-4 shrink-0" />
          {link.label}
        </Link>
      );
    });

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 border-r bg-card min-h-[calc(100vh-64px)] flex-col shrink-0 print:hidden">
        <div className="flex-1 py-6 px-4 space-y-1.5">{renderLinks(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden print:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[82vw] bg-card border-r shadow-xl flex flex-col">
            <div className="flex h-16 items-center justify-between px-4 border-b">
              <BrandLogo size="sm" />
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                aria-label="Cerrar menú"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="px-4 py-3 border-b bg-muted/30">
              <p className="text-sm font-medium truncate">{me.email}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{roleLabel}</p>
            </div>

            <nav className="flex-1 py-4 px-3 space-y-1.5 overflow-y-auto">
              {renderLinks(true)}
            </nav>

            <div className="p-3 border-t">
              <Button
                variant="outline"
                className="w-full justify-start gap-2 text-destructive hover:text-destructive"
                onClick={() => {
                  if (onClose) onClose();
                  logout();
                  router.replace("/login");
                }}
              >
                <LogOut className="h-4 w-4" />
                Cerrar sesión
              </Button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
