"use client";

import { useState } from "react";
import { BOTON, Campo } from "../../../compartido/ui/campo";

export type CerrarSinConteoAccion = (turnoId: string, motivo: string) => Promise<{ error: string } | null>;

export function CerrarSinConteo({ cerrar }: { cerrar: (motivo: string) => Promise<{ error: string } | null> }) {
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  if (!abierto) return <button type="button" onClick={() => setAbierto(true)} className="mt-1 p-2 pl-0 font-semibold text-red-800 underline">Cerrar sin conteo</button>;
  return (
    <form
      className="mt-2 space-y-3 rounded-lg bg-slate-100 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const motivo = String(new FormData(e.currentTarget).get("motivo"));
        setError("");
        setOcupado(true);
        const r = await cerrar(motivo).catch(() => ({ error: "No se pudo cerrar. Intenta otra vez." }));
        setOcupado(false);
        if (r) setError(r.error);
      }}
    >
      <p>Úsalo solo si la caja ya no puede cerrarlo, por ejemplo si se perdió el equipo. No se podrá deshacer.</p>
      <Campo etiqueta="Motivo del cierre" name="motivo" required maxLength={500} />
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <button disabled={ocupado} className={BOTON}>Cerrar turno</button>
      <button type="button" onClick={() => setAbierto(false)} className="p-3 underline">Cancelar</button>
    </form>
  );
}
