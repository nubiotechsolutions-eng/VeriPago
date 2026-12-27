"use client";

import { useState } from "react";
import { BOTON, Campo } from "../../../compartido/ui/campo";

export type CrearSucursal = (negocioId: string, nombre: string, direccion: string) => Promise<{ error: string } | null>;

export function NuevaSucursal({ negocioId, crear }: { negocioId: string; crear: CrearSucursal }) {
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  if (!abierto) {
    return <button type="button" onClick={() => setAbierto(true)} className="mt-4 p-2 pl-0 font-semibold text-marca underline">Agregar sucursal</button>;
  }
  return (
    <form
      className="mt-4 space-y-3 rounded-xl border border-borde bg-white p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        setError("");
        setOcupado(true);
        const r = await crear(negocioId, String(datos.get("nombre")), String(datos.get("direccion")))
          .catch(() => ({ error: "No se pudo crear. Intenta otra vez." }));
        setOcupado(false);
        if (r) setError(r.error);
        else setAbierto(false);
      }}
    >
      <Campo etiqueta="Nombre de la sucursal" name="nombre" required maxLength={120} />
      <Campo etiqueta="Dirección" name="direccion" maxLength={200} placeholder="Opcional" />
      <p className="text-slate-600">Cada sucursal usa su propio Yape y su propio celular.</p>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <button disabled={ocupado} className={BOTON}>Crear sucursal</button>
      <button type="button" onClick={() => setAbierto(false)} className="p-3 underline">Cancelar</button>
    </form>
  );
}
