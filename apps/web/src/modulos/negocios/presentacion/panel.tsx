import { formatearSoles } from "../../../compartido/dinero/dinero";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import { estadoLector } from "../../../compartido/lector/senal";
import { Confirmar } from "../../../compartido/ui/confirmar";
import { GraficoHoras } from "../../../compartido/ui/grafico-horas";
import { Dato, TARJETA, TONO } from "../../../compartido/ui/tarjeta";
import { elegirLocal, nombreLibre, totalCentimos, type NegocioPanel, type SucursalPanel } from "../dominio/panel";
import { Configuracion } from "./configuracion";
import { NuevaSucursal, type CrearSucursal } from "./nueva-sucursal";
import { PagosSucursal } from "./pagos-sucursal";
import { SelectorLocal } from "./selector-local";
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

type Props = { negocios: NegocioPanel[]; local: string | undefined; ahora: string; acciones: AccionesPanel };

export function Panel({ negocios, local, ahora, acciones }: Props) {
  const primero = negocios[0];
  if (!primero) {
    return <p className="mt-6 text-lg">Tu cuenta todavía no administra ningún negocio. Escribe a quien te dio el acceso.</p>;
  }
  const { locales, actual } = elegirLocal(negocios, local);
  const n = actual?.negocio ?? primero;
  const nombre = (l: (typeof locales)[number]) => (negocios.length > 1 ? `${l.negocio.nombre} · ${l.sucursal.nombre}` : l.sucursal.nombre);
  // Lo que no se ve en pantalla no debe fallar en silencio.
  const porRevisar = locales.filter((l) => l !== actual && estadoLector(l.sucursal.lector, ahora).nivel === "mal");
  // Un negocio sin sucursales no sale en el selector: se le ofrece crear la primera.
  const vacios = negocios.filter((x) => x !== n && x.sucursales.length === 0);
  return (
    <>
      {actual && locales.length > 1 && (
        <SelectorLocal actual={actual.sucursal.id} locales={locales.map((l) => ({
          id: l.sucursal.id, texto: `${nombre(l)} — ${formatearSoles(totalCentimos(l.sucursal.pagos))} hoy`,
        }))} />
      )}
      {porRevisar.length > 0 && (
        <p role="alert" className={`mb-4 rounded-lg px-3 py-2 font-semibold ${TONO.mal}`}>Celular sin señal en: {porRevisar.map(nombre).join(", ")}. Elige ese local para revisarlo.</p>
      )}
      <section key={actual?.sucursal.id ?? n.id} className="mb-10">
        <h1 className="text-2xl font-bold text-tinta">{n.nombre}</h1>
        {actual && <Sucursal sucursal={actual.sucursal} ahora={ahora} acciones={acciones} />}
        <NuevaSucursal negocioId={n.id} crear={acciones.crearSucursal} />
      </section>
      {vacios.map((x) => (
        <section key={x.id} className="mb-10">
          <h2 className="text-2xl font-bold text-tinta">{x.nombre}</h2>
          <NuevaSucursal negocioId={x.id} crear={acciones.crearSucursal} />
        </section>
      ))}
    </>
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
