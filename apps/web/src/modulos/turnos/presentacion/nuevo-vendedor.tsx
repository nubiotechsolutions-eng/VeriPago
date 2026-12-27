"use client";

import { useState } from "react";
import { BOTON, Campo } from "../../../compartido/ui/campo";

export type CrearVendedor = (sucursalId: string, nombre: string) => Promise<{ error: string } | null>;

export function NuevoVendedor({ sucursalId, crear }: { sucursalId: string; crear: CrearVendedor }) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  return (
    <form
      className="mt-4 flex flex-wrap items-end gap-2 border-t border-borde pt-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const formulario = e.currentTarget;
        setError("");
        setOcupado(true);
        const r = await crear(sucursalId, String(new FormData(formulario).get("nombre"))).catch(() => ({ error: "No se pudo agregar. Intenta otra vez." }));
        setOcupado(false);
        if (r) setError(r.error);
        else formulario.reset();
      }}
    >
      <div className="grow"><Campo etiqueta="Nombre del vendedor" name="nombre" required maxLength={80} autoComplete="off" /></div>
      <button disabled={ocupado} className={`${BOTON} min-h-[52px]`}>Agregar</button>
      {error && <p role="alert" className="w-full text-red-800">{error}</p>}
    </form>
  );
}
