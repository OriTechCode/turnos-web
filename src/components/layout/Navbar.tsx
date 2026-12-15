"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/auth/auth.store";
import { Button } from "@/components/ui/button";
import { NotificationsBell } from "@/components/layout/NotificationsBell";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { ChangePasswordDialog } from "@/components/auth/ChangePasswordDialog";
import { KeyRound, LogOut, Menu } from "lucide-react";

interface NavbarProps {
  onMenuClick?: () => void;
}

export function Navbar({ onMenuClick }: NavbarProps) {
  const router = useRouter();
  const me = useAuthStore((s) => s.me);
  const logout = useAuthStore((s) => s.logout);
  const [pwdOpen, setPwdOpen] = useState(false);

  const homeHref =
    me?.role === "ADMIN"
      ? "/admin/dashboard"
      : me?.role === "PROVIDER"
        ? "/provider/agenda"
        : "/client/booking";

  const roleLabel =
    me?.role === "ADMIN"
      ? "Administrador"
      : me?.role === "PROVIDER"
        ? "Profesional"
        : me?.role === "CLIENT"
          ? "Paciente"
          : "";

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 print:hidden">
      <div className="flex h-16 items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex items-center gap-2 min-w-0">
          {me && onMenuClick && (
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden shrink-0"
              onClick={onMenuClick}
              aria-label="Abrir menú de navegación"
            >
              <Menu className="h-5 w-5" />
            </Button>
          )}
          <Link href={homeHref} className="hover:opacity-90 transition-opacity shrink-0">
            <BrandLogo size="md" />
          </Link>
        </div>

        {me && (
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <NotificationsBell />

            <div className="hidden sm:flex flex-col items-end text-sm">
              <span className="font-medium leading-none">{me.email}</span>
              <span className="text-xs text-muted-foreground mt-1">{roleLabel}</span>
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setPwdOpen(true)}
              title="Cambiar contraseña"
            >
              <KeyRound className="h-4 w-4" />
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                logout();
                router.replace("/login");
              }}
              title="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      <ChangePasswordDialog open={pwdOpen} onOpenChange={setPwdOpen} />
    </header>
  );
}
