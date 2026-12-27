import Link from "next/link";
import type { ReactNode } from "react";
import { formatearSoles } from "../../../compartido/dinero/dinero";
import { TablaPagos } from "../../../compartido/ui/tabla-pagos";
import { Dato } from "../../../compartido/ui/tarjeta";
import { totalCentimos, type CajaPanel } from "../dominio/panel";

/** Solo lectura: el vendedor valida desde su propio equipo. */
export function VistaCaja({ caja: c, children }: { caja: CajaPanel; children: ReactNode }) {
  return (
    <>
      <Link href="/panel/vendedores" className="inline-block p-2 pl-0 font-semibold text-marca underline">Volver a Vendedores</Link>
      <h1 className="break-words text-2xl font-bold text-tinta">{c.nombre}</h1>
      <p className="text-slate-600">{c.sucursal}</p>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:gap-5">
        <Dato titulo="Yapes atendidos hoy" valor={formatearSoles(totalCentimos(c.pagos))}>Solo por este vendedor</Dato>
        <Dato titulo="Pagos atendidos" valor={String(c.pagos.length)}>Hoy</Dato>
      </div>
      <div className="mt-4"><TablaPagos titulo="Pagos que atendió hoy" filas={c.pagos} vacio="Este vendedor todavía no atendió pagos hoy." /></div>
      {children}
    </>
  );
}
