"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BOTON_CHICO } from "@/compartido/ui/botones";
import { CuentaConectada } from "@/composicion/acceso-navegador";
import { RecordarPanel } from "@/composicion/opcion-lector";
import { CON_TURNOS } from "@/compartido/config/producto";
import { Marco, type Seccion } from "@/compartido/ui/marco";

const SECCIONES: Seccion[] = [
  { texto: "Inicio", icono: "inicio", destino: "/panel" },
  { texto: "Pagos", icono: "pagos", destino: "/panel/pagos" },
  { texto: "Cierres de caja", icono: "cierres", ...(CON_TURNOS && { destino: "/panel/cierres" }) },
  { texto: "Vendedores", icono: "equipo", destino: "/panel/vendedores" },
  ...(CON_TURNOS ? [{ texto: "Equipo", icono: "equipo", destino: "/panel/equipo" } as const] : []),
  { texto: "Sucursales", icono: "sucursal", destino: "/panel/sucursales" },
  { texto: "Mi plan", icono: "plan" },
];

/** El detalle de un vendedor pertenece a Vendedores, aunque su dirección sea otra. */
const seccionDe = (ruta: string) =>
  ruta.startsWith("/panel/caja/") ? "/panel/vendedores" : ruta.split("/").slice(0, 3).join("/");

/** `sinAcceso`: no queda ningún negocio abierto que mostrar. */
export type Acceso = { correo: string; superadmin: boolean; desactivados: string[]; sinAcceso: boolean };

export function MarcoPanel({ acceso, clavePush, children }: { acceso: Acceso; clavePush: string; children: ReactNode }) {
  const actual = seccionDe(usePathname());
  const { correo, superadmin, desactivados, sinAcceso } = acceso;
  return (
    <Marco
      secciones={SECCIONES.map((s) => ({ ...s, actual: s.destino === actual }))}
      barra={
        <>
          <span className="hidden min-w-0 truncate text-slate-600 lg:mr-auto lg:block">{correo}</span>
          {superadmin && <Link href="/superadmin" className={BOTON_CHICO}>Superadmin</Link>}
          <CuentaConectada correo={correo} clavePush={clavePush} />
        </>
      }
    >
      <RecordarPanel />
      {desactivados.length > 0 && (
        <div role="alert" className="mb-4 rounded-xl border-2 border-red-800 bg-red-50 p-4">
          <p className="text-lg font-bold text-red-900">{desactivados.join(", ")}: acceso desactivado</p>
          <p>Tus datos siguen guardados. Escribe a quien te dio el acceso para reactivarlo.</p>
        </div>
      )}
      {!(sinAcceso && desactivados.length > 0) && children}
    </Marco>
  );
}
