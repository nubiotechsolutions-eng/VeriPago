"use client";

import { useState, type ReactNode } from "react";
import { BOTON_CHICO } from "./botones";
import { formatearSoles } from "../dinero/dinero";
import { mostrarDia, mostrarHora } from "../fechas/fechas";
import { Icono } from "./iconos";
import type { ConfirmarPago } from "./confirmar-pago";
import { DetallePago } from "./detalle-pago";
import { FILA, TOCAR_FILA } from "./fila";
import { TARJETA } from "./tarjeta";

export type FilaPago = {
  id: string;
  pagador: string;
  montoCentimos: number;
  codigo: string | null;
  recibidoEn: string;
  atendido: boolean;
  atendidoPor: string | null;
  destacado?: boolean;
  retraso?: boolean;
  sucursal?: string;
  /** Solo para el administrador. */
  conFoto?: boolean;
};

const ATENDIDOS_A_LA_VISTA = 5;
const COLUMNAS = "md:grid md:grid-cols-[7.5rem_5.5rem_3.5rem_minmax(0,1fr)_5.5rem_7rem] md:items-center md:gap-3 md:text-[15px]";
const CON_SUCURSAL = "md:grid md:grid-cols-[7.5rem_6rem_3.5rem_minmax(0,1fr)_minmax(0,1fr)_5.5rem_7rem] md:items-center md:gap-3 md:text-[15px]";

/** Tabla en PC y tarjetas en celular, con el mismo contenido. Los pagos sin atender nunca se ocultan. */
export function TablaPagos({ titulo, filas, vacio, herramienta, confirmar, filtros, completa = false, conFecha = completa }: {
  titulo: string; filas: FilaPago[]; vacio: string; herramienta?: ReactNode;
  /** Para el administrador: al tocar un pago se abre, y ahí se confirma o se ve su foto. */
  confirmar?: ConfirmarPago;
  /** Debajo del título, a todo el ancho. */
  filtros?: ReactNode;
  /** Historial: no resume los atendidos. */
  completa?: boolean;
  /** En un solo día basta la hora. */
  conFecha?: boolean;
}) {
  const [todos, setTodos] = useState(false);
  const [abierto, setAbierto] = useState<string | null>(null);
  const elegido = filas.find((f) => f.id === abierto);
  const conSucursal = filas.some((f) => f.sucursal !== undefined);
  let atendidos = 0;
  const visibles = filas.filter((f) => completa || todos || !f.atendido || ++atendidos <= ATENDIDOS_A_LA_VISTA);

  return (
    <section className={`${TARJETA} min-w-0 overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <h3 className="font-bold text-tinta">{titulo}</h3>
        {herramienta}
        {filtros && <div className="w-full">{filtros}</div>}
      </div>
      {filas.length === 0 ? <p className="border-t border-borde p-8 text-center text-slate-600">{vacio}</p> : (
        <>
          <div aria-hidden className={`hidden border-y border-borde bg-fondo px-4 py-2 font-semibold text-tinta ${conSucursal ? CON_SUCURSAL : COLUMNAS}`}>
            <span>Estado</span><span>Monto</span><span>Código</span><span>Pagador</span>{conSucursal && <span>Sucursal</span>}<span>{conFecha ? "Fecha" : "Hora"}</span><span>Atendido por</span>
          </div>
          <ul className="divide-y divide-borde border-t border-borde md:border-t-0">
            {visibles.map((f) => <Fila key={f.id} fila={f} abrir={confirmar && (() => setAbierto(f.id))} conFecha={conFecha} />)}
          </ul>
          {(filas.length > visibles.length || todos) && (
            <p className="border-t border-borde px-4 py-3 text-sm text-slate-600">
              Mostrando {visibles.length} de {filas.length} ·{" "}
              <button type="button" onClick={() => setTodos(!todos)} className={`${BOTON_CHICO} ml-1`}>{todos ? "Ver menos" : "Ver todos"}</button>
            </p>
          )}
        </>
      )}
      {confirmar && elegido && <DetallePago pago={elegido} confirmar={confirmar} cerrar={() => setAbierto(null)} />}
    </section>
  );
}

function Fila({ fila: f, abrir, conFecha }: { fila: FilaPago; abrir: (() => void) | undefined; conFecha: boolean }) {
  const grande = f.atendido ? "text-xl" : "text-3xl";
  return (
    <li className={`grid grid-cols-2 gap-x-3 gap-y-1 px-4 py-3 ${f.sucursal === undefined ? COLUMNAS : CON_SUCURSAL} ${f.destacado ? "bg-exito-suave" : ""} ${abrir ? FILA : ""}`}>
      <span className="order-3 md:order-none">
        <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-sm ${f.atendido ? "bg-exito-suave text-exito" : "bg-amber-100 text-amber-900"}`}>
          <Icono nombre={f.atendido ? "listo" : "espera"} className="size-4" />{f.atendido ? "Atendido" : "Sin atender"}
        </span>
      </span>
      <span className={`order-1 font-bold tabular-nums text-tinta md:order-none md:whitespace-nowrap md:text-base ${grande}`}>{formatearSoles(f.montoCentimos)}</span>
      <span className={`order-2 text-right font-bold tabular-nums slashed-zero text-tinta md:order-none md:text-left md:text-base ${grande}`}>
        <span className="mr-1 text-sm font-normal text-slate-600 md:hidden">Cód.</span>{f.codigo ?? "—"}
      </span>
      <span className="order-5 min-w-0 break-words md:order-none">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {abrir ? <button type="button" onClick={abrir} aria-label={`Ver pago de ${f.pagador}, ${formatearSoles(f.montoCentimos)}`} className={TOCAR_FILA}>{f.pagador}</button> : f.pagador}
          {f.conFoto && <span title="Con foto"><Icono nombre="camara" className="size-4 text-slate-600" /><span className="sr-only">Con foto</span></span>}
        </span>
        {f.retraso && <span className="block text-sm font-semibold text-amber-900">Llegó con retraso</span>}
      </span>
      {f.sucursal !== undefined && <span className="order-7 col-span-2 min-w-0 break-words text-slate-600 md:order-none md:col-span-1"><span className="md:sr-only">Sucursal: </span>{f.sucursal}</span>}
      <span className="order-4 text-right text-slate-600 md:order-none md:text-left">{conFecha && <span className="block">{mostrarDia(f.recibidoEn)}</span>}{mostrarHora(f.recibidoEn)}</span>
      <span className="order-6 flex min-w-0 items-center justify-end gap-1 text-slate-600 md:order-none md:justify-between">
        <span className="min-w-0 break-words">{f.atendidoPor ? <><span className="md:sr-only">Por </span>{f.atendidoPor}</> : <span className="hidden md:inline">—</span>}</span>
        {abrir && <Icono nombre="abrir" className="size-4" />}
      </span>
    </li>
  );
}
