"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../lib/auth/AuthProvider";

export default function HomeRedirect() {
  const router = useRouter();
  const { ready, user } = useAuth();

  useEffect(() => {
    // La pantalla principal nunca debe quedarse en un cargador infinito
    // cuando falta la configuración de Supabase. El login muestra el aviso
    // concreto de configuración y permite diagnosticarlo.
    if (!ready) return;
    router.replace(user ? "/inicio" : "/login");
  }, [ready, user, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f6fc] text-sm text-slate-500 dark:bg-[#080d19] dark:text-slate-400">
      Cargando STIAN...
    </main>
  );
}
