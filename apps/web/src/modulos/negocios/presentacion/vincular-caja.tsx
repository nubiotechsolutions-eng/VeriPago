"use client";

import { useState } from "react";
import { useRetenido } from "../../../compartido/ui/retenido";
import { mostrarCodigo } from "../../../compartido/vinculacion/codigo";

export type CodigoCaja = { codigo: string; enlace: string; qr: string };
export type CrearCodigoCaja = (sucursalId: string, nombre: string) => Promise<CodigoCaja | { error: string }>;

const comparar = (nombre: string) => nombre.trim().replace(/\s+/g, " ").toLowerCase();

export function VincularCaja({ sucursalId, sugerido, cajas, crear }: { sucursalId: string; sugerido: string; cajas: readonly { nombre: string }[]; crear: CrearCodigoCaja }) {
  const [retenido, setRetenido] = useRetenido<CodigoCaja & { nombre: string }>(`caja:${sucursalId}`);
  // Si la caja ya aparece vinculada, su código está gastado.
  const codigo = retenido && !cajas.some((c) => comparar(c.nombre) === comparar(retenido.nombre)) ? retenido : null;
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const generar = async (nombre: string) => {
    setOcupado(true);
    setError("");
    try {
      const r = await crear(sucursalId, nombre);
      if ("error" in r) setError(r.error);
      else setRetenido({ ...r, nombre });
    } catch {
      setError("No se pudo crear el código. Intenta otra vez.");
    }
    setOcupado(false);
  };

  return (
    <div className="mt-4 border-t border-slate-200 pt-4">
      <form
        className="flex flex-wrap items-end gap-2"
        action={(datos) => generar(String(datos.get("nombre")))}
      >
        <label className="grow font-semibold">
          Nombre de la caja
          <input key={sugerido} name="nombre" defaultValue={sugerido} required maxLength={80} className="mt-1 block w-full rounded-lg border-2 border-slate-400 bg-white p-2 font-normal" />
        </label>
        <button disabled={ocupado} className="rounded-lg bg-marca px-4 py-3 font-semibold text-white disabled:opacity-60">Vincular caja</button>
      </form>
      {error && <p role="alert" className="mt-2 text-red-800">{error}</p>}
      {codigo && (
        <div className="mt-4 rounded-lg bg-slate-100 p-4 text-center">
          <p>Escanéalo desde <strong>{codigo.nombre}</strong>. No vence y sirve para un solo equipo.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- imagen generada en el momento */}
          <img src={codigo.qr} alt="Código QR para vincular la caja" width={240} height={240} className="mx-auto my-3" />
          <p className="font-mono text-2xl font-bold tracking-widest">{mostrarCodigo(codigo.codigo)}</p>
          <a href={codigo.enlace} target="_blank" rel="noreferrer" className="mt-2 inline-block p-2 font-semibold text-marca underline">Abrir la caja en este equipo</a>
          <button type="button" onClick={() => setRetenido(null)} className="block w-full p-2 underline">Cerrar</button>
        </div>
      )}
    </div>
  );
}
