"use client";

import { useState } from "react";
import { BOTON_NEUTRO, BOTON_PELIGRO } from "./botones";
import { MensajeError } from "./mensaje-error";
import { useAccion } from "./usar-accion";

/** Pide un segundo toque antes de ejecutar. */
export function Confirmar({ texto, pregunta, accion }: { texto: string; pregunta: string; accion: () => Promise<{ error: string } | null> }) {
  const [abierto, setAbierto] = useState(false);
  const { ocupado, error, ejecutar } = useAccion();

  if (!abierto) {
    return <button type="button" onClick={() => setAbierto(true)} className={BOTON_PELIGRO}>{texto}</button>;
  }
  return (
    <span role="group" aria-label={pregunta} className="block rounded-lg bg-red-50 p-3">
      <span className="mb-3 block">{pregunta}</span>
      <button
        type="button" disabled={ocupado} className={BOTON_PELIGRO}
        onClick={() => void ejecutar(accion, () => setAbierto(false))}
      >
        Sí, {texto.toLowerCase()}
      </button>
      <button type="button" onClick={() => setAbierto(false)} className={`${BOTON_NEUTRO} ml-2`}>Cancelar</button>
      <MensajeError texto={error} className="mt-2" />
    </span>
  );
}
