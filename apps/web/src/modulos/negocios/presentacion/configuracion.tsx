"use client";

import { useState, type ReactNode } from "react";

/** Empieza abierta si falta algo. No se cierra sola: dentro puede haber datos por copiar. */
export function Configuracion({ incompleta, children }: { incompleta: boolean; children: ReactNode }) {
  const [abierta, setAbierta] = useState(incompleta);
  return (
    <section>
      <button type="button" aria-expanded={abierta} onClick={() => setAbierta(!abierta)} className="flex w-full justify-between py-2 font-semibold">
        Celular y cajas <span aria-hidden>{abierta ? "−" : "+"}</span>
      </button>
      <div hidden={!abierta}>{children}</div>
    </section>
  );
}
