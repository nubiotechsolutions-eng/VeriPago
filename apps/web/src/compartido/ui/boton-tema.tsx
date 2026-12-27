"use client";

import { COOKIE_TEMA } from "../config/producto";
import { Icono } from "./iconos";

/** El icono lo decide el CSS: así el servidor y el navegador siempre coinciden. */
export function BotonTema({ className = "" }: { className?: string }) {
  const cambiar = () => {
    const raiz = document.documentElement;
    const oscuro = raiz.dataset.tema !== "oscuro";
    if (oscuro) raiz.dataset.tema = "oscuro";
    else delete raiz.dataset.tema;
    document.cookie = `${COOKIE_TEMA}=${oscuro ? "oscuro" : "claro"}; path=/; max-age=31536000; samesite=lax`;
  };
  return (
    <button type="button" onClick={cambiar} aria-label="Cambiar entre modo claro y oscuro" title="Modo claro u oscuro" className={`rounded-lg border border-borde p-2 text-slate-700 hover:bg-slate-100 ${className}`}>
      <Icono nombre="luna" className="size-5 oscuro:hidden" />
      <Icono nombre="sol" className="hidden size-5 oscuro:block" />
    </button>
  );
}
