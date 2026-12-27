"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { COOKIE_LOCAL } from "../dominio/panel";

export function SelectorLocal({ locales, actual }: { locales: { id: string; texto: string }[]; actual: string }) {
  const router = useRouter();
  const [cambiando, cambiar] = useTransition();
  const elegir = (id: string) => {
    // Solo recuerda qué mirar: el servidor vuelve a comprobar que sea un local propio.
    document.cookie = `${COOKIE_LOCAL}=${id}; path=/panel; max-age=31536000; samesite=lax`;
    cambiar(() => router.refresh());
  };
  return (
    <label className="mb-4 block font-semibold">
      {cambiando ? "Cambiando…" : "Local que estás viendo"}
      <select key={actual} defaultValue={actual} disabled={cambiando} onChange={(x) => elegir(x.target.value)} className="mt-1 block w-full max-w-xl rounded-lg border-2 border-marca bg-superficie p-3 text-base font-semibold text-tinta">
        {locales.map((l) => <option key={l.id} value={l.id}>{l.texto}</option>)}
      </select>
    </label>
  );
}
