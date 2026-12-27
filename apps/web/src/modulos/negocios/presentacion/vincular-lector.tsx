"use client";

import { useState } from "react";
import { BOTON } from "../../../compartido/ui/campo";
import { Copiable } from "../../../compartido/ui/copiable";

export type CredencialLector = { credencial: string; urlAviso: string; urlSenal: string };
export type VincularLectorAccion = (sucursalId: string) => Promise<CredencialLector | { error: string }>;

export function VincularLector({ sucursalId, reemplaza, vincular, ver }: { sucursalId: string; reemplaza: boolean; vincular: VincularLectorAccion; ver: VincularLectorAccion }) {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState<CredencialLector | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const pedir = async (accion: VincularLectorAccion) => {
    setOcupado(true);
    setError("");
    try {
      const r = await accion(sucursalId);
      if ("error" in r) setError(r.error);
      else setDatos(r);
    } catch {
      setError("No se pudo completar. Intenta otra vez.");
    }
    setOcupado(false);
  };

  if (datos) {
    return (
      <div className="mt-3 rounded-lg bg-slate-100 p-4">
        <p className="font-semibold">Copia estos datos en MacroDroid, en el celular que recibe los Yapes.</p>
        <p>La misma credencial sirve para los avisos y la señal, y no vence ni cambia. Puedes volver a verla cuando quieras. No la compartas.</p>
        <Copiable etiqueta="Dirección para los avisos (POST)" valor={datos.urlAviso} />
        <Copiable etiqueta="Dirección para la señal, cada 5 minutos (POST)" valor={datos.urlSenal} />
        <Copiable etiqueta="Encabezado Authorization" valor={`Bearer ${datos.credencial}`} />
        <button type="button" onClick={() => { setDatos(null); setAbierto(false); }} className={`${BOTON} mt-4`}>Cerrar</button>
      </div>
    );
  }
  if (!abierto) {
    const enlace = "block p-2 pl-0 font-semibold text-marca underline disabled:opacity-60";
    return (
      <>
        {reemplaza && <button type="button" disabled={ocupado} onClick={() => void pedir(ver)} className={enlace}>Ver datos de conexión</button>}
        <button type="button" onClick={() => { setError(""); setAbierto(true); }} className={enlace}>{reemplaza ? "Cambiar celular" : "Vincular celular"}</button>
        {error && <p role="alert" className="text-red-800">{error}</p>}
      </>
    );
  }
  return (
    <div className="mt-2 rounded-lg bg-slate-100 p-4">
      <p>{reemplaza ? "Se creará una credencial nueva: el celular actual dejará de enviar avisos y tendrás que actualizar MacroDroid." : "Se creará el acceso para el celular que recibe los Yapes de esta sucursal."}</p>
      <button type="button" disabled={ocupado} onClick={() => void pedir(vincular)} className={`${BOTON} mt-3`}>Continuar</button>
      <button type="button" onClick={() => setAbierto(false)} className="p-3 underline">Cancelar</button>
      {error && <p role="alert" className="mt-2 text-red-800">{error}</p>}
    </div>
  );
}
