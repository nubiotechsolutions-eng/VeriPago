import Link from "next/link";
import { formatearSoles } from "../../../compartido/dinero/dinero";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import { estadoLector } from "../../../compartido/lector/senal";
import type { ConfirmarPago } from "../../../compartido/ui/confirmar-pago";
import { GraficoHoras } from "../../../compartido/ui/grafico-horas";
import { Dato, TONO } from "../../../compartido/ui/tarjeta";
import { totalCentimos, type NegocioPanel, type SucursalPanel } from "../dominio/panel";
import { PagosSucursal } from "./pagos-sucursal";
import { Vendedores, type CrearCodigoCaja } from "./vendedores";
import { VistaLocal } from "./vista-local";

export type AccionesPanel = {
  crearCodigoCaja: CrearCodigoCaja;
  confirmarPago: ConfirmarPago;
  anularCodigo: (id: string) => Promise<{ error: string } | null>;
  revocarCaja: (id: string) => Promise<{ error: string } | null>;
};
type Props = { negocios: NegocioPanel[]; local: string | undefined; ahora: string; acciones: AccionesPanel };

export function Panel({ negocios, local, ahora, acciones }: Props) {
  return (
    <VistaLocal negocios={negocios} local={local} ahora={ahora}>
      {(_, s) => s
        ? <Sucursal sucursal={s} ahora={ahora} acciones={acciones} />
        : <p className="mt-3">Este negocio no tiene sucursales. <Link href="/panel/configuracion" className="font-semibold text-marca underline">Agrega la primera en Configuración</Link>.</p>}
    </VistaLocal>
  );
}

function Sucursal({ sucursal: s, ahora, acciones }: { sucursal: SucursalPanel; ahora: string; acciones: AccionesPanel }) {
  const lector = estadoLector(s.lector, ahora);
  return (
    <article id={`sucursal-${s.id}`} className="mt-3 scroll-mt-24 space-y-4 lg:space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold text-slate-700">{s.nombre}</h2>
        {lector.nivel === "mal" && (
          <p className={`rounded-full px-3 py-1 text-sm font-semibold ${TONO.mal}`}>El celular no envía señal hace {lector.minutos} min. Revísalo.</p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-5">
        <Dato titulo="Total recibido hoy" valor={formatearSoles(totalCentimos(s.pagos))}>Solo Yape</Dato>
        <Dato titulo="Avisos de pago" valor={String(s.pagos.length)}>{s.pagos.filter((p) => !p.atendido).length} sin atender</Dato>
        <Dato titulo="Estado del lector" valor={lector.estado} className="col-span-2 sm:col-span-1">
          <span className={`inline-block rounded-full px-2 ${TONO[lector.nivel]}`}>
            {!s.lector ? <Link href="/panel/configuracion" className="font-semibold text-marca underline">Vincula el celular</Link> : s.lector.ultimaSenalEn ? `Señal: ${mostrarHora(s.lector.ultimaSenalEn)}` : "Esperando la primera señal"}
          </span>
        </Dato>
      </div>
      {s.pagos.length > 0 && (
        <div className="grid items-start gap-4 lg:gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <PagosSucursal pagos={s.pagos} confirmar={acciones.confirmarPago} />
          <GraficoHoras pagos={s.pagos} />
        </div>
      )}

      <Vendedores sucursalId={s.id} cajas={s.cajas} codigos={s.codigos} crear={acciones.crearCodigoCaja} quitar={acciones.revocarCaja} anular={acciones.anularCodigo} />
    </article>
  );
}
