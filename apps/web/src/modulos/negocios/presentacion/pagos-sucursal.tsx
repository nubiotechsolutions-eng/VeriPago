"use client";

import { useState } from "react";
import { esReciente, filtrarPagos, filtrarPorEstado, type FiltroEstado } from "../../../compartido/pagos/resumen";
import { Buscador } from "../../../compartido/ui/buscador";
import type { ConfirmarPago } from "../../../compartido/ui/confirmar-pago";
import { Segmentos } from "../../../compartido/ui/segmentos";
import { TablaPagos } from "../../../compartido/ui/tabla-pagos";
import type { PagoPanel } from "../dominio/panel";

export function PagosSucursal({ pagos, ahora, confirmar }: { pagos: PagoPanel[]; ahora: string; confirmar: ConfirmarPago }) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState<FiltroEstado>("todos");
  const opciones = ([["todos", "Todos"], ["sin_atender", "Sin atender"], ["atendidos", "Atendidos"]] as const)
    .map(([valor, texto]) => ({ valor, texto, cantidad: filtrarPorEstado(pagos, valor).length }));
  const filas = filtrarPagos(filtrarPorEstado(pagos, estado), busqueda).map((p) => ({ ...p, destacado: esReciente(p.recibidoEn, ahora) }));
  return (
    <TablaPagos
      confirmar={confirmar} titulo="Pagos de hoy" filas={filas}
      vacio={estado === "sin_atender" && !busqueda ? "Todo atendido. No queda ningún pago por revisar." : "Ningún pago de hoy coincide."}
      filtros={<Segmentos etiqueta="Ver pagos" opciones={opciones} valor={estado} cambiar={setEstado} />}
      herramienta={<Buscador valor={busqueda} cambiar={setBusqueda} className="w-full sm:w-64" />}
    />
  );
}
