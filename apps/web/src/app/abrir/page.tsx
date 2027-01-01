"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { rutaInicial } from "@/compartido/ui/seccion-inicial";

/** Primera página de la app de Android. El ingreso lleva al panel si ya hay sesión. */
export default function PaginaAbrir() {
  const router = useRouter();
  useEffect(() => router.replace(rutaInicial()), [router]);
  return <p role="status" className="p-6 text-center text-slate-600">Abriendo…</p>;
}
