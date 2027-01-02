"use client";

type Opcion<T extends string> = { valor: T; texto: string; cantidad?: number };

/** Elegir una vista entre pocas, con un toque. */
export function Segmentos<T extends string>({ etiqueta, opciones, valor, cambiar }: { etiqueta: string; opciones: readonly Opcion<T>[]; valor: T; cambiar: (valor: T) => void }) {
  return (
    <div role="group" aria-label={etiqueta} className="flex flex-wrap gap-2">
      {opciones.map((o) => (
        <button
          key={o.valor} type="button" aria-pressed={o.valor === valor} onClick={() => cambiar(o.valor)}
          className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${o.valor === valor ? "border-marca bg-boton text-white" : "border-slate-400 text-slate-700 hover:bg-slate-50"}`}
        >
          {o.texto}{o.cantidad !== undefined && <span className="ml-1.5 tabular-nums">{o.cantidad}</span>}
        </button>
      ))}
    </div>
  );
}
