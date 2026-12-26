import { formatearSoles } from "../../../compartido/dinero/dinero";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import { totalCentimos, type NegocioPanel, type SucursalPanel } from "../dominio/panel";
import { VincularCaja, type CrearCodigoCaja } from "./vincular-caja";

export function Panel({ negocios, crearCodigo }: { negocios: NegocioPanel[]; crearCodigo: CrearCodigoCaja }) {
  if (negocios.length === 0) {
    return <p className="mt-6 text-lg">Tu cuenta todavía no administra ningún negocio.</p>;
  }
  return negocios.map((n) => (
    <section key={n.id} className="mt-6">
      <h1 className="text-3xl font-bold">{n.nombre}</h1>
      {n.sucursales.map((s) => <Sucursal key={s.id} sucursal={s} crearCodigo={crearCodigo} />)}
    </section>
  ));
}

function Sucursal({ sucursal: s, crearCodigo }: { sucursal: SucursalPanel; crearCodigo: CrearCodigoCaja }) {
  const lector = !s.tieneLector
    ? "Celular lector sin vincular"
    : s.ultimaSenalEn ? `Última señal del celular lector: ${mostrarHora(s.ultimaSenalEn)}` : "Celular lector sin señal todavía";
  return (
    <article className="mt-4 rounded-xl border border-stone-300 bg-white p-5">
      <h2 className="text-xl font-bold">{s.nombre}</h2>
      <p className="mt-2 text-stone-600">Avisos de pago de hoy</p>
      <p className="text-4xl font-bold tabular-nums">{formatearSoles(totalCentimos(s.pagos))}</p>
      <p className="text-stone-700">{s.pagos.length} {s.pagos.length === 1 ? "pago" : "pagos"} · {s.pagos.filter((p) => !p.atendido).length} sin atender</p>
      <p className="mt-3">{lector}</p>
      <p>{s.cajas.length ? `Cajas vinculadas: ${s.cajas.join(", ")}` : "Ninguna caja vinculada"}</p>
      <VincularCaja sucursalId={s.id} sugerido={`Caja ${s.cajas.length + 1}`} crear={crearCodigo} />
      {s.pagos.length > 0 && (
        <ul className="mt-4 divide-y divide-stone-200 border-t border-stone-200">
          {s.pagos.map((p) => (
            <li key={p.id} className="flex justify-between gap-3 py-2">
              <span>{p.pagador}<span className="block text-sm text-stone-600">{mostrarHora(p.recibidoEn)} · código {p.codigo ?? "—"} · {p.atendido ? "atendido" : "sin atender"}</span></span>
              <span className="font-bold tabular-nums">{formatearSoles(p.montoCentimos)}</span>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
