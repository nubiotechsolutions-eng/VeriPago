import Link from "next/link";
import type { ReactNode } from "react";
import { atajos, type Rango } from "../fechas/rango";
import { FormularioFiltros } from "./formulario-filtros";
import { TARJETA } from "./tarjeta";

export const SELECTOR = "mt-1 block h-11 w-full rounded-lg border-2 border-slate-400 bg-superficie p-2 font-normal";

/** Los filtros quedan en la dirección y se pueden guardar o compartir. */
export function FiltroFechas({ ruta, rango, hoy, otros, children }: {
  ruta: string; rango: Rango; hoy: string; otros: Record<string, string>; children?: ReactNode;
}) {
  return (
    <section aria-label="Filtros" className={`${TARJETA} mt-4 p-4`}>
      <div className="flex flex-wrap gap-2">
        {atajos(hoy).map((a) => {
          const actual = a.desde === rango.desde && a.hasta === rango.hasta;
          return (
            <Link
              key={a.texto} href={`${ruta}?${new URLSearchParams({ ...otros, desde: a.desde, hasta: a.hasta })}`} aria-current={actual ? "true" : undefined}
              className={`rounded-full border px-4 py-2 font-semibold ${actual ? "border-marca bg-boton text-white" : "border-slate-400 text-slate-700 hover:bg-slate-50"}`}
            >
              {a.texto}
            </Link>
          );
        })}
      </div>
      {/* La clave rehace los campos cuando la dirección cambia. */}
      <FormularioFiltros key={JSON.stringify([rango.desde, rango.hasta, otros])} ruta={ruta} activos={Object.keys(otros).length}>
        <label className="font-semibold">Desde<input type="date" name="desde" defaultValue={rango.desde} max={hoy} className={SELECTOR} /></label>
        <label className="font-semibold">Hasta<input type="date" name="hasta" defaultValue={rango.hasta} max={hoy} className={SELECTOR} /></label>
        {children}
      </FormularioFiltros>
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
