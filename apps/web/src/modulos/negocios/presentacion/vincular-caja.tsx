"use client";

import { useState } from "react";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import { mostrarCodigo } from "../../../compartido/vinculacion/codigo";

export type CodigoCaja = { codigo: string; enlace: string; qr: string; venceEn: string };
export type CrearCodigoCaja = (sucursalId: string, nombre: string) => Promise<CodigoCaja | { error: string }>;

export function VincularCaja({ sucursalId, sugerido, crear }: { sucursalId: string; sugerido: string; crear: CrearCodigoCaja }) {
  const [codigo, setCodigo] = useState<CodigoCaja | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const generar = async (nombre: string) => {
    setOcupado(true);
    setError("");
    try {
      const r = await crear(sucursalId, nombre);
      if ("error" in r) setError(r.error);
      else setCodigo(r);
    } catch {
      setError("No se pudo crear el código. Intenta otra vez.");
    }
    setOcupado(false);
  };

  return (
    <div className="mt-4 border-t border-stone-200 pt-4">
      <form
        className="flex flex-wrap items-end gap-2"
        action={(datos) => generar(String(datos.get("nombre")))}
      >
        <label className="grow font-semibold">
          Nombre de la caja
          <input key={sugerido} name="nombre" defaultValue={sugerido} required maxLength={80} className="mt-1 block w-full rounded-lg border-2 border-stone-400 bg-white p-2 font-normal" />
        </label>
        <button disabled={ocupado} className="rounded-lg bg-green-900 px-4 py-3 font-semibold text-white disabled:opacity-60">Vincular caja</button>
      </form>
      {error && <p role="alert" className="mt-2 text-red-800">{error}</p>}
      {codigo && (
        <div className="mt-4 rounded-lg bg-stone-100 p-4 text-center">
          <p>Escanéalo desde la caja. Sirve una sola vez y vence a las {mostrarHora(codigo.venceEn)}</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- imagen generada en el momento */}
          <img src={codigo.qr} alt="Código QR para vincular la caja" width={240} height={240} className="mx-auto my-3" />
          <p className="font-mono text-2xl font-bold tracking-widest">{mostrarCodigo(codigo.codigo)}</p>
          <a href={codigo.enlace} target="_blank" rel="noreferrer" className="mt-2 inline-block p-2 font-semibold underline">Abrir la caja en este equipo</a>
        </div>
      )}
    </div>
  );
}
