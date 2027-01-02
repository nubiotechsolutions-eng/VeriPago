import type { ReactNode } from "react";
import { Icono, type NombreIcono } from "./iconos";

export const TARJETA = "rounded-xl border border-borde bg-superficie shadow-sm shadow-marca/5";

export type Tono = "bien" | "mal" | "gris";
export const TONO: Record<Tono, string> = {
  bien: "bg-exito-suave text-exito",
  mal: "bg-red-100 text-red-800",
  gris: "bg-slate-100 text-slate-700",
};

export function Dato({ titulo, valor, icono, className = "", children }: { titulo: string; valor: string; icono?: NombreIcono; className?: string; children?: ReactNode }) {
  return (
    <section aria-label={titulo} className={`${TARJETA} p-4 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-600">{titulo}</p>
        {icono && <span className="hidden rounded-lg bg-marca-suave p-1.5 text-marca sm:block"><Icono nombre={icono} /></span>}
      </div>
      <p className="text-2xl font-bold tabular-nums text-tinta">{valor}</p>
      <div className="mt-1 text-sm text-slate-600">{children}</div>
    </section>
  );
}
