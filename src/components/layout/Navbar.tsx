"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/auth/auth.store";
import { Button } from "@/components/ui/button";
import { NotificationsBell } from "@/components/layout/NotificationsBell";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { LogOut } from "lucide-react";

export function Navbar() {
  const router = useRouter();
  const me = useAuthStore((s) => s.me);
  const logout = useAuthStore((s) => s.logout);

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
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 print:hidden">
      <div className="flex h-16 items-center justify-between px-6">
        <Link href={homeHref} className="hover:opacity-90 transition-opacity">
          <BrandLogo size="md" />
        </Link>

        {me && (
          <div className="flex items-center gap-3">
            <NotificationsBell />

            <div className="hidden sm:flex flex-col items-end text-sm">
              <span className="font-medium leading-none">{me.email}</span>
              <span className="text-xs text-muted-foreground mt-1">{roleLabel}</span>
            </div>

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
    </header>
  );
}
