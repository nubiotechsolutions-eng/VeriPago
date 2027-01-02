"use client";

import { useState } from "react";
import { BOTON, BOTON_NEUTRO, BOTON_PELIGRO } from "../../../compartido/ui/botones";
import { Campo } from "../../../compartido/ui/campo";
import { MensajeError } from "../../../compartido/ui/mensaje-error";
import { useAccion } from "../../../compartido/ui/usar-accion";

export type CerrarSinConteoAccion = (turnoId: string, motivo: string) => Promise<{ error: string } | null>;

export function CerrarSinConteo({ cerrar }: { cerrar: (motivo: string) => Promise<{ error: string } | null> }) {
  const [abierto, setAbierto] = useState(false);
  const { ocupado, error, ejecutar } = useAccion("No se pudo cerrar. Intenta otra vez.");
  if (!abierto) return <button type="button" onClick={() => setAbierto(true)} className={`${BOTON_PELIGRO} mt-2`}>Cerrar sin conteo</button>;
  return (
    <form
      className="mt-2 space-y-3 rounded-lg bg-slate-100 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const motivo = String(new FormData(e.currentTarget).get("motivo"));
        void ejecutar(() => cerrar(motivo));
      }}
    >
      <p>Úsalo solo si la caja ya no puede cerrarlo, por ejemplo si se perdió el equipo. No se podrá deshacer.</p>
      <Campo etiqueta="Motivo del cierre" name="motivo" required maxLength={500} />
      <MensajeError texto={error} />
      <button disabled={ocupado} className={BOTON}>Cerrar turno</button>
      <button type="button" onClick={() => setAbierto(false)} className={`${BOTON_NEUTRO} ml-2`}>Cancelar</button>
    </form>
  );
}
