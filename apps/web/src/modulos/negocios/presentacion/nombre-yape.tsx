"use client";

import { useState } from "react";
import { BOTON } from "../../../compartido/ui/botones";
import { Campo } from "../../../compartido/ui/campo";
import { MensajeError } from "../../../compartido/ui/mensaje-error";
import { useAccion } from "../../../compartido/ui/usar-accion";

export type GuardarNombreYape = (sucursalId: string, nombre: string) => Promise<{ error: string } | null>;

export function NombreYape({ sucursalId, actual, guardar }: { sucursalId: string; actual: string | null; guardar: GuardarNombreYape }) {
  const [guardado, setGuardado] = useState(false);
  const { ocupado, error, ejecutar } = useAccion("No se pudo guardar. Intenta otra vez.");
  return (
    <form
      className="mt-3 max-w-md space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const nombre = String(new FormData(e.currentTarget).get("nombreYape"));
        setGuardado(false);
        void ejecutar(() => guardar(sucursalId, nombre), () => setGuardado(true));
      }}
    >
      <Campo etiqueta="Nombre que ve el cliente al pagar" name="nombreYape" defaultValue={actual ?? ""} maxLength={80} autoComplete="off" placeholder="Ejemplo: María Per*" />
      <p className="text-slate-600">Escríbelo igual que en Yape. Si un pago no llega y la foto muestra otro nombre, el vendedor recibe un aviso. No bloquea ningún pago.</p>
      <MensajeError texto={error} className="font-semibold" />
      {guardado && <p role="status" className="font-semibold text-exito">Guardado.</p>}
      <button disabled={ocupado} className={BOTON}>{ocupado ? "Guardando…" : "Guardar nombre"}</button>
    </form>
  );
}
