import Link from "next/link";
import type { ReactNode } from "react";
import { BOTON_SECUNDARIO } from "../../../compartido/ui/botones";
import { formatearSoles } from "../../../compartido/dinero/dinero";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import { estadoLector } from "../../../compartido/lector/senal";
import type { ConfirmarPago } from "../../../compartido/ui/confirmar-pago";
import { GraficoHoras } from "../../../compartido/ui/grafico-horas";
import { Dato, TARJETA, TONO } from "../../../compartido/ui/tarjeta";
import { totalCentimos, type NegocioPanel, type SucursalInicio } from "../dominio/panel";
import { PagosSucursal } from "./pagos-sucursal";
import { PrimerosPasos } from "./primeros-pasos";
import { VistaLocal } from "./vista-local";

type Props = { enVivo: ReactNode; negocios: NegocioPanel<SucursalInicio>[]; local: string | undefined; ahora: string; confirmar: ConfirmarPago };

export function Panel({ enVivo, negocios, local, ahora, confirmar }: Props) {
  return (
    <VistaLocal enVivo={enVivo} negocios={negocios} local={local} ahora={ahora}>
      {(_, s) => s
        ? <Sucursal sucursal={s} ahora={ahora} confirmar={confirmar} />
        : <div className="mt-3"><p>Este negocio no tiene sucursales.</p><Link href="/panel/sucursales" className={`${BOTON_SECUNDARIO} mt-3`}>Agregar la primera</Link></div>}
    </VistaLocal>
  );
}

function Sucursal({ sucursal: s, ahora, confirmar }: { sucursal: SucursalInicio; ahora: string; confirmar: ConfirmarPago }) {
  const lector = estadoLector(s.lector, ahora);
  return (
    <article id={`sucursal-${s.id}`} className="mt-3 scroll-mt-24 space-y-4 lg:space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold text-slate-700">{s.nombre}</h2>
        {lector.nivel === "mal" && (
          <p className={`rounded-full px-3 py-1 text-sm font-semibold ${TONO.mal}`}>El celular no envía señal hace {lector.minutos} min. Revísalo.</p>
        )}
      </div>
      <PrimerosPasos sucursal={s} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-5">
        <Dato icono="pagos" titulo="Total recibido hoy" valor={formatearSoles(totalCentimos(s.pagos))}>Solo Yape</Dato>
        <Dato icono="campana" titulo="Avisos de pago" valor={String(s.pagos.length)}>{s.pagos.filter((p) => !p.atendido).length} sin atender</Dato>
        <Dato icono="escudo" titulo="Estado del lector" valor={lector.estado} className="col-span-2 sm:col-span-1">
          <span className={`inline-block rounded-full px-2 ${TONO[lector.nivel]}`}>
            {!s.lector ? "Falta vincular el celular" : s.lector.ultimaSenalEn ? `Señal: ${mostrarHora(s.lector.ultimaSenalEn)}` : "Esperando la primera señal"}
          </span>
        </Dato>
      </div>
      {s.pagos.length > 0 ? (
        <div className="grid items-start gap-4 lg:gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <PagosSucursal pagos={s.pagos} ahora={ahora} confirmar={confirmar} />
          <GraficoHoras pagos={s.pagos} />
        </div>
      ) : <p className={`${TARJETA} p-8 text-center text-slate-600`}>Todavía no hay Yapes hoy. Aparecerán aquí solos, sin recargar.</p>}
    </article>
  );
}
