import Link from "next/link";
import type { ReactNode } from "react";
import { formatearSoles } from "../../../compartido/dinero/dinero";
import { TablaPagos } from "../../../compartido/ui/tabla-pagos";
import { Dato } from "../../../compartido/ui/tarjeta";
import { totalCentimos, type CajaPanel } from "../dominio/panel";

/** Solo lectura: la caja se maneja desde el equipo del vendedor. */
export function VistaCaja({ caja: c, children }: { caja: CajaPanel; children: ReactNode }) {
  return (
    <>
      <Link href="/panel" className="inline-block p-2 pl-0 font-semibold text-marca underline">Volver a Inicio</Link>
      <h1 className="break-words text-2xl font-bold text-tinta">{c.nombre}</h1>
      <p className="text-slate-600">{c.sucursal}</p>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:gap-5">
        <Dato titulo="Yapes atendidos hoy" valor={formatearSoles(totalCentimos(c.pagos))}>Solo por esta caja</Dato>
        <Dato titulo="Pagos atendidos" valor={String(c.pagos.length)}>Hoy</Dato>
      </div>
      <div className="mt-4"><TablaPagos titulo="Pagos que atendió hoy" filas={c.pagos} vacio="Esta caja todavía no atendió pagos hoy." /></div>
      <h2 className="mt-6 text-lg font-bold text-tinta">Turnos de los últimos 7 días</h2>
      {children}
    </>
  );
}
