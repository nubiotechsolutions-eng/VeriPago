import type { ReactNode } from "react";
import { atajos, type Rango } from "../fechas/rango";
import { BOTON } from "./campo";
import { TARJETA } from "./tarjeta";

export const SELECTOR = "mt-1 block w-full rounded-lg border-2 border-slate-400 bg-superficie p-2 font-normal";

/** Formulario GET: los filtros quedan en la dirección y se pueden guardar o compartir. */
export function FiltroFechas({ ruta, rango, hoy, otros, children }: {
  ruta: string; rango: Rango; hoy: string; otros: Record<string, string>; children?: ReactNode;
}) {
  return (
    <section aria-label="Filtros" className={`${TARJETA} mt-4 p-4`}>
      <div className="flex flex-wrap gap-2">
        {atajos(hoy).map((a) => {
          const actual = a.desde === rango.desde && a.hasta === rango.hasta;
          return (
            <a
              key={a.texto} href={`${ruta}?${new URLSearchParams({ ...otros, desde: a.desde, hasta: a.hasta })}`} aria-current={actual ? "true" : undefined}
              className={`rounded-full border px-4 py-2 font-semibold ${actual ? "border-marca bg-boton text-white" : "border-slate-400 text-slate-700 hover:bg-slate-50"}`}
            >
              {a.texto}
            </a>
          );
        })}
      </div>
      {/* La clave rehace los campos cuando un atajo cambia las fechas. */}
      <form key={`${rango.desde}${rango.hasta}`} action={ruta} className="mt-4 grid grid-cols-2 items-end gap-3 lg:grid-cols-6">
        <label className="font-semibold">Desde<input type="date" name="desde" defaultValue={rango.desde} max={hoy} className={SELECTOR} /></label>
        <label className="font-semibold">Hasta<input type="date" name="hasta" defaultValue={rango.hasta} max={hoy} className={SELECTOR} /></label>
        {children}
        <button className={BOTON}>Buscar</button>
      </form>
    </section>
  );
}

export function SelectorSucursal({ sucursales, valor }: { sucursales: { id: string; nombre: string }[]; valor: string }) {
  if (sucursales.length < 2) return null;
  return (
    <label className="font-semibold">Sucursal
      <select name="sucursal" defaultValue={valor} className={SELECTOR}>
        <option value="">Todas</option>
        {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
      </select>
    </label>
  );
}
