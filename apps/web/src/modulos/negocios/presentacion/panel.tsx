import { formatearSoles } from "../../../compartido/dinero/dinero";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import { Confirmar } from "../../../compartido/ui/confirmar";
import { nombreLibre, totalCentimos, type NegocioPanel, type SucursalPanel } from "../dominio/panel";
import { Configuracion } from "./configuracion";
import { NuevaSucursal, type CrearSucursal } from "./nueva-sucursal";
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

export function Panel({ negocios, acciones }: { negocios: NegocioPanel[]; acciones: AccionesPanel }) {
  if (negocios.length === 0) {
    return <p className="mt-6 text-lg">Tu cuenta todavía no administra ningún negocio. Escribe a quien te dio el acceso.</p>;
  }
  return negocios.map((n) => (
    <section key={n.id} className="mt-6">
      <h1 className="text-3xl font-bold">{n.nombre}</h1>
      {n.sucursales.map((s) => <Sucursal key={s.id} sucursal={s} acciones={acciones} />)}
      <NuevaSucursal negocioId={n.id} crear={acciones.crearSucursal} />
    </section>
  ));
}

function Sucursal({ sucursal: s, acciones }: { sucursal: SucursalPanel; acciones: AccionesPanel }) {
  return (
    <article className="mt-4 rounded-xl border border-stone-300 bg-white p-5">
      <h2 className="text-xl font-bold">{s.nombre}</h2>
      <p className="mt-2 text-stone-600">Avisos de pago de hoy</p>
      <p className="text-4xl font-bold tabular-nums">{formatearSoles(totalCentimos(s.pagos))}</p>
      <p className="text-stone-700">{s.pagos.length} {s.pagos.length === 1 ? "pago" : "pagos"} · {s.pagos.filter((p) => !p.atendido).length} sin atender</p>

      {s.pagos.length > 0 && (
        <section className="mt-4 border-t border-stone-200 pt-4">
          <h3 className="font-bold">Pagos de hoy</h3>
          <ul className="divide-y divide-stone-200">
            {s.pagos.map((p) => (
              <li key={p.id} className="flex justify-between gap-3 py-2">
                <span>{p.pagador}<span className="block text-sm text-stone-600">{mostrarHora(p.recibidoEn)} · código {p.codigo ?? "—"} · {p.atendido ? "atendido" : "sin atender"}</span></span>
                <span className="font-bold tabular-nums">{formatearSoles(p.montoCentimos)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Configuracion incompleta={!s.lector || s.cajas.length === 0}>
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

      <section className="mt-4 border-t border-stone-200 pt-4">
        <h3 className="font-bold">Cajas</h3>
        {s.cajas.length === 0 && <p>Ninguna caja vinculada</p>}
        <ul>
          {s.cajas.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
              {c.nombre}
              <Confirmar texto="Quitar caja" pregunta={`${c.nombre} dejará de ver los pagos.`} accion={acciones.revocarCaja.bind(null, c.id)} />
            </li>
          ))}
        </ul>
        <VincularCaja sucursalId={s.id} sugerido={nombreLibre(s.cajas)} cajas={s.cajas} crear={acciones.crearCodigoCaja} />
      </section>
      </Configuracion>
    </article>
  );
}
