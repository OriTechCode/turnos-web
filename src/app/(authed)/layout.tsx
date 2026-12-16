"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import { useAuthStore } from "@/lib/auth/auth.store";
import { getMe } from "@/lib/api/auth";

export default function AuthedLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const me = useAuthStore((s) => s.me);
  const setMe = useAuthStore((s) => s.setMe);
  const logout = useAuthStore((s) => s.logout);

  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    async function boot() {
      if (!token) {
        router.replace("/login");
        return;
      }
      try {
        if (!me) setMe(await getMe());
      } catch {
        logout();
        router.replace("/login");
      } finally {
        setLoading(false);
      }
    }
    boot();
  }, [token, me, setMe, logout, router]);

  if (loading) return <div className="p-6">Cargando...</div>;
  if (!token) return null;

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden flex flex-col bg-muted/40">
      <Navbar onMenuClick={() => setMobileMenuOpen((v) => !v)} />
      <div className="flex flex-1 min-w-0 min-h-0">
        <Sidebar
          mobileOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
        />
        <main className="flex-1 min-w-0 p-4 sm:p-6 overflow-x-hidden md:overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
