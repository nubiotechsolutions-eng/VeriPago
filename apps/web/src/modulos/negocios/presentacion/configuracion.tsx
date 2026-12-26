"use client";

import { useState, type ReactNode } from "react";

/** Empieza abierta si falta algo. No se cierra sola: dentro puede haber una credencial que se muestra una vez. */
export function Configuracion({ incompleta, children }: { incompleta: boolean; children: ReactNode }) {
  const [abierta, setAbierta] = useState(incompleta);
  return (
    <section className="mt-4 border-t border-stone-200 pt-2">
      <button type="button" aria-expanded={abierta} onClick={() => setAbierta(!abierta)} className="flex w-full justify-between py-2 font-semibold">
        Celular y cajas <span aria-hidden>{abierta ? "−" : "+"}</span>
      </button>
      <div hidden={!abierta}>{children}</div>
    </section>
  );
}
