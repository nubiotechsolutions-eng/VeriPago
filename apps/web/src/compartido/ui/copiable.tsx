"use client";

import { useState } from "react";
import { BOTON_CHICO } from "./botones";

export function Copiable({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const [estado, setEstado] = useState("Copiar");
  return (
    <div className="mt-3">
      <p className="text-sm text-slate-600">{etiqueta}</p>
      <div className="flex items-center gap-2 rounded-lg border border-borde bg-superficie p-2">
        <code className="grow break-all">{valor}</code>
        <button
          type="button" aria-label={`Copiar ${etiqueta}`} className={`${BOTON_CHICO} shrink-0`}
          onClick={() => navigator.clipboard.writeText(valor).then(() => setEstado("Copiado"), () => setEstado("Cópialo a mano"))}
        >
          {estado}
        </button>
      </div>
    </div>
  );
}
