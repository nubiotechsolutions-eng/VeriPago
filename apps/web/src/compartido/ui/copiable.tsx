"use client";

import { useState } from "react";

export function Copiable({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const [estado, setEstado] = useState("Copiar");
  return (
    <div className="mt-3">
      <p className="text-sm text-slate-600">{etiqueta}</p>
      <div className="flex items-center gap-2 rounded-lg border border-borde bg-superficie p-2">
        <code className="grow break-all">{valor}</code>
        <button
          type="button" aria-label={`Copiar ${etiqueta}`} className="shrink-0 p-2 font-semibold text-marca underline"
          onClick={() => navigator.clipboard.writeText(valor).then(() => setEstado("Copiado"), () => setEstado("Cópialo a mano"))}
        >
          {estado}
        </button>
      </div>
    </div>
  );
}
