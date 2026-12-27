import { formatearSoles } from "../../../compartido/dinero/dinero";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import { estadoLector } from "../../../compartido/lector/senal";
import { Confirmar } from "../../../compartido/ui/confirmar";
import { GraficoHoras } from "../../../compartido/ui/grafico-horas";
import { Dato, TARJETA, TONO } from "../../../compartido/ui/tarjeta";
import { nombreLibre, totalCentimos, type NegocioPanel, type SucursalPanel } from "../dominio/panel";
import { Configuracion } from "./configuracion";
import { NuevaSucursal, type CrearSucursal } from "./nueva-sucursal";
import { PagosSucursal } from "./pagos-sucursal";
import { VincularCaja, type CrearCodigoCaja } from "./vincular-caja";
import { VincularLector, type VincularLectorAccion } from "./vincular-lector";

export type AccionesPanel = {
  crearCodigoCaja: CrearCodigoCaja;
  crearSucursal: CrearSucursal;
  vincularLector: VincularLectorAccion;
  verConexion: VincularLectorAccion;
  revocarLector: (id: string) => Promise<{ error: string } | null>;
  revocarCaja: (id: string) => Promise<{ error: string } | null>;
};

export function Panel({ negocios, ahora, acciones }: { negocios: NegocioPanel[]; ahora: string; acciones: AccionesPanel }) {
  if (negocios.length === 0) {
    return <p className="mt-6 text-lg">Tu cuenta todavía no administra ningún negocio. Escribe a quien te dio el acceso.</p>;
  }
  return negocios.map((n) => (
    <section key={n.id} className="mb-10">
      <h1 className="text-2xl font-bold text-tinta">{n.nombre}</h1>
      {n.sucursales.map((s) => <Sucursal key={s.id} sucursal={s} ahora={ahora} acciones={acciones} />)}
      <NuevaSucursal negocioId={n.id} crear={acciones.crearSucursal} />
    </section>
  ));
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
            {s.lector?.ultimaSenalEn ? `Señal: ${mostrarHora(s.lector.ultimaSenalEn)}` : s.lector ? "Esperando la primera señal" : "Vincula el celular"}
          </span>
        </Dato>
      </div>
      {s.pagos.length > 0 && (
        <div className="grid items-start gap-4 lg:gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <PagosSucursal pagos={s.pagos} />
          <GraficoHoras pagos={s.pagos} />
        </div>
      )}

      <VincularCaja sucursalId={s.id} sugerido={nombreLibre([...s.cajas, ...s.codigos])} codigos={s.codigos} crear={acciones.crearCodigoCaja} />

      <div className={`${TARJETA} px-4 py-2`}>
      <Configuracion incompleta={!s.lector}>
      <section className="mt-2">
        <h3 className="font-bold">Celular que recibe los Yapes</h3>
        <p>
          {!s.lector ? "Sin vincular"
            : s.lector.ultimaSenalEn ? `Última señal: ${mostrarHora(s.lector.ultimaSenalEn)}` : "Vinculado, sin señal todavía"}
        </p>
        <VincularLector sucursalId={s.id} reemplaza={s.lector !== null} vincular={acciones.vincularLector} ver={acciones.verConexion} />
        {s.lector && (
          <Confirmar texto="Quitar celular" pregunta="Dejarán de llegar avisos a esta sucursal." accion={acciones.revocarLector.bind(null, s.lector.id)} />
        )}
      </section>

      <section className="mt-4 border-t border-slate-200 pt-4">
        <h3 className="font-bold">Vendedores y cajas vinculados</h3>
        {s.cajas.length === 0 && <p>Ninguno todavía</p>}
        <ul>
          {s.cajas.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
              {c.nombre}
              <Confirmar texto="Quitar caja" pregunta={`${c.nombre} dejará de ver los pagos.`} accion={acciones.revocarCaja.bind(null, c.id)} />
            </li>
          ))}
        </ul>
      </section>
      </Configuracion>
      </div>
    </article>
  );
}
