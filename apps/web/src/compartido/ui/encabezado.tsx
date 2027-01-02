import type { ReactNode } from "react";

export const TITULO = "min-w-0 break-words text-2xl font-bold text-tinta";

/** Título de una sección, con su acción principal a la derecha. */
export function Encabezado({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className={TITULO}>{titulo}</h1>
        {texto && <p className="break-words text-slate-600">{texto}</p>}
      </div>
      {children}
    </div>
  );
}
