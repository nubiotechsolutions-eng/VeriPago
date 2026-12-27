import Link from "next/link";
import type { ReactNode } from "react";
import { BotonSalir } from "@/composicion/acceso-navegador";
import { Marco, type Seccion } from "@/compartido/ui/marco";

const SECCIONES: Seccion[] = [
  { texto: "Inicio", icono: "inicio", destino: "/panel" },
  { texto: "Pagos", icono: "pagos", destino: "/panel/pagos" },
  { texto: "Cierres de caja", icono: "cierres", destino: "/panel/cierres" },
  { texto: "Equipo", icono: "equipo", destino: "/panel/equipo" },
  { texto: "Mi plan", icono: "plan" },
];

export function MarcoPanel({ actual, correo, superadmin, children }: { actual: string; correo: string; superadmin: boolean; children: ReactNode }) {
  return (
    <Marco
      secciones={SECCIONES.map((s) => ({ ...s, actual: s.destino === actual }))}
      barra={
        <>
          <span className="hidden min-w-0 truncate text-slate-600 lg:mr-auto lg:block">{correo}</span>
          {superadmin && <Link href="/superadmin" className="p-2 font-semibold text-marca hover:underline">Superadmin</Link>}
          <BotonSalir />
        </>
      }
    >
      {children}
    </Marco>
  );
}
