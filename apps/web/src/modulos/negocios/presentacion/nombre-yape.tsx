"use client";

import { useState } from "react";
import { BOTON, Campo } from "../../../compartido/ui/campo";

export type GuardarNombreYape = (sucursalId: string, nombre: string) => Promise<{ error: string } | null>;

export function NombreYape({ sucursalId, actual, guardar }: { sucursalId: string; actual: string | null; guardar: GuardarNombreYape }) {
  const [aviso, setAviso] = useState<{ error: boolean; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  return (
    <form
      className="mt-3 max-w-md space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const nombre = String(new FormData(e.currentTarget).get("nombreYape"));
        setAviso(null);
        setOcupado(true);
        const r = await guardar(sucursalId, nombre).catch(() => ({ error: "No se pudo guardar. Intenta otra vez." }));
        setOcupado(false);
        setAviso(r ? { error: true, texto: r.error } : { error: false, texto: "Guardado." });
      }}
    >
      <Campo etiqueta="Nombre que ve el cliente al pagar" name="nombreYape" defaultValue={actual ?? ""} maxLength={80} autoComplete="off" placeholder="Ejemplo: María Per*" />
      <p className="text-slate-600">Escríbelo igual que en Yape. Si un pago no llega y la foto muestra otro nombre, el vendedor recibe un aviso. No bloquea ningún pago.</p>
      {aviso && <p role={aviso.error ? "alert" : "status"} className={`font-semibold ${aviso.error ? "text-red-800" : "text-exito"}`}>{aviso.texto}</p>}
      <button disabled={ocupado} className={BOTON}>{ocupado ? "Guardando…" : "Guardar nombre"}</button>
    </form>
  );
}
