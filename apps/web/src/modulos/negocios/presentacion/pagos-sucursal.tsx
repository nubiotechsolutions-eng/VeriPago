"use client";

import { useState } from "react";
import { filtrarPagos } from "../../../compartido/pagos/resumen";
import { Buscador } from "../../../compartido/ui/buscador";
import type { ConfirmarPago } from "../../../compartido/ui/confirmar-pago";
import { TablaPagos } from "../../../compartido/ui/tabla-pagos";
import type { PagoPanel } from "../dominio/panel";

export function PagosSucursal({ pagos, confirmar }: { pagos: PagoPanel[]; confirmar: ConfirmarPago }) {
  const [busqueda, setBusqueda] = useState("");
  return (
    <TablaPagos
      confirmar={confirmar} titulo="Pagos de hoy" vacio="Ningún pago de hoy coincide." filas={filtrarPagos(pagos, busqueda)}
      herramienta={<Buscador valor={busqueda} cambiar={setBusqueda} className="w-full sm:w-64" />}
    />
  );
}
