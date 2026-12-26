"use client";

import { useState } from "react";
import { BOTON } from "../../../compartido/ui/campo";
import { Copiable } from "../../../compartido/ui/copiable";

export type CredencialLector = { credencial: string; urlAviso: string; urlSenal: string };
export type VincularLectorAccion = (sucursalId: string) => Promise<CredencialLector | { error: string }>;

export function VincularLector({ sucursalId, reemplaza, vincular }: { sucursalId: string; reemplaza: boolean; vincular: VincularLectorAccion }) {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState<CredencialLector | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const crear = async () => {
    setOcupado(true);
    setError("");
    try {
      const r = await vincular(sucursalId);
      if ("error" in r) setError(r.error);
      else setDatos(r);
    } catch {
      setError("No se pudo vincular. Intenta otra vez.");
    }
    setOcupado(false);
  };

  if (datos) {
    return (
      <div className="mt-3 rounded-lg bg-stone-100 p-4">
        <p className="font-semibold">Copia estos datos en MacroDroid, en el celular que recibe los Yapes.</p>
        <p>La credencial se muestra solo ahora. No la compartas ni la incluyas en capturas.</p>
        <Copiable etiqueta="Dirección para los avisos (POST)" valor={datos.urlAviso} />
        <Copiable etiqueta="Dirección para la señal, cada 5 minutos (POST)" valor={datos.urlSenal} />
        <Copiable etiqueta="Encabezado Authorization" valor={`Bearer ${datos.credencial}`} />
        <button type="button" onClick={() => { setDatos(null); setAbierto(false); }} className={`${BOTON} mt-4`}>Ya la copié</button>
      </div>
    );
  }
  if (!abierto) {
    return <button type="button" onClick={() => setAbierto(true)} className="p-2 pl-0 font-semibold underline">{reemplaza ? "Cambiar celular" : "Vincular celular"}</button>;
  }
  return (
    <div className="mt-2 rounded-lg bg-stone-100 p-4">
      <p>{reemplaza ? "El celular actual dejará de enviar avisos en cuanto continúes." : "Se creará el acceso para el celular que recibe los Yapes de esta sucursal."}</p>
      <button type="button" disabled={ocupado} onClick={() => void crear()} className={`${BOTON} mt-3`}>Continuar</button>
      <button type="button" onClick={() => setAbierto(false)} className="p-3 underline">Cancelar</button>
      {error && <p role="alert" className="mt-2 text-red-800">{error}</p>}
    </div>
  );
}
