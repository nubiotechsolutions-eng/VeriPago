"use client";

import { useState } from "react";

/** Pide un segundo toque antes de ejecutar. */
export function Confirmar({ texto, pregunta, accion }: { texto: string; pregunta: string; accion: () => Promise<{ error: string } | null> }) {
  const [abierto, setAbierto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  if (!abierto) {
    return <button type="button" onClick={() => setAbierto(true)} className="p-2 pl-0 font-semibold text-red-800 underline">{texto}</button>;
  }
  return (
    <span role="group" aria-label={pregunta} className="block rounded-lg bg-red-50 p-3">
      {pregunta}{" "}
      <button
        type="button" disabled={ocupado} className="p-2 font-semibold text-red-800 underline"
        onClick={async () => {
          setOcupado(true);
          const r = await accion().catch(() => ({ error: "No se pudo completar. Intenta otra vez." }));
          setOcupado(false);
          if (r) setError(r.error);
          else setAbierto(false);
        }}
      >
        Sí, {texto.toLowerCase()}
      </button>
      <button type="button" onClick={() => setAbierto(false)} className="p-2 underline">Cancelar</button>
      {error && <span role="alert" className="block text-red-800">{error}</span>}
    </span>
  );
}
