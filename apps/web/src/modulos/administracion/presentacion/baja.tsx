"use client";

import { useState } from "react";
import { Campo } from "../../../compartido/ui/campo";
import type { NegocioAdmin } from "../aplicacion/puertos";

type Resultado = Promise<{ error: string } | null>;
export type AccionesBaja = {
  desactivar: (negocioId: string, motivo: string) => Resultado;
  reactivar: (negocioId: string, motivo: string) => Resultado;
  eliminar: (negocioId: string, nombre: string, motivo: string) => Promise<{ error: string } | { cuentas: number }>;
};
type Paso = "desactivar" | "reactivar" | "eliminar";

const TEXTO: Record<Paso, { boton: string; explicacion: string; confirmar: string }> = {
  desactivar: {
    boton: "Desactivar negocio", confirmar: "Sí, desactivar",
    explicacion: "El dueño y los vendedores dejarán de entrar. No se borra nada y los Yapes que lleguen se siguen guardando. Puedes reactivarlo cuando quieras.",
  },
  reactivar: {
    boton: "Reactivar negocio", confirmar: "Sí, reactivar",
    explicacion: "El dueño y los vendedores volverán a entrar como antes, sin vincular nada otra vez.",
  },
  eliminar: {
    boton: "Eliminar para siempre", confirmar: "Eliminar todo",
    explicacion: "Se borrarán sus pagos, cierres, vendedores, celulares, sucursales y las cuentas de sus usuarios. No se puede deshacer. Un usuario que también tiene otro negocio conserva su cuenta.",
  },
};

export function Baja({ negocio, acciones, alEliminar }: { negocio: NegocioAdmin; acciones: AccionesBaja; alEliminar: (cuentas: number) => void }) {
  const [paso, setPaso] = useState<Paso | null>(null);
  const [motivo, setMotivo] = useState("");
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const abrir = (nuevo: Paso | null) => {
    setPaso(nuevo);
    setMotivo("");
    setNombre("");
    setError("");
  };
  const ejecutar = async (elegido: Paso) => {
    setOcupado(true);
    setError("");
    try {
      const r = elegido === "eliminar" ? await acciones.eliminar(negocio.id, nombre, motivo) : await acciones[elegido](negocio.id, motivo);
      if (r && "error" in r) setError(r.error);
      else {
        abrir(null);
        if (r) alEliminar(r.cuentas);
      }
    } catch {
      setError("No se pudo completar. Intenta otra vez.");
    }
    setOcupado(false);
  };

  const pasos: Paso[] = negocio.estado === "suspendido" ? ["reactivar", "eliminar"] : ["desactivar"];
  if (!paso) {
    return (
      <div className="mt-2 flex flex-wrap gap-x-4 border-t border-slate-200 pt-2">
        {pasos.map((p) => (
          <button key={p} type="button" onClick={() => abrir(p)} className={`p-2 pl-0 font-semibold underline ${p === "reactivar" ? "text-marca" : "text-red-800"}`}>
            {TEXTO[p].boton}
          </button>
        ))}
      </div>
    );
  }
  const peligro = paso !== "reactivar";
  return (
    <form
      aria-label={TEXTO[paso].boton}
      className={`mt-3 space-y-3 rounded-lg p-4 ${peligro ? "bg-red-50" : "bg-marca-suave"}`}
      onSubmit={(e) => {
        e.preventDefault();
        void ejecutar(paso);
      }}
    >
      <p>{TEXTO[paso].explicacion}</p>
      <Campo etiqueta="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} required maxLength={500} autoComplete="off" />
      {paso === "eliminar" && (
        <Campo etiqueta={`Escribe "${negocio.nombre}" para confirmar`} value={nombre} onChange={(e) => setNombre(e.target.value)} required autoComplete="off" />
      )}
      <button
        disabled={ocupado || !motivo.trim() || (paso === "eliminar" && nombre.trim() !== negocio.nombre.trim())}
        className={`rounded-lg px-4 py-3 font-semibold text-white disabled:opacity-60 ${peligro ? "bg-alerta" : "bg-boton"}`}
      >
        {ocupado ? "Un momento…" : TEXTO[paso].confirmar}
      </button>
      <button type="button" disabled={ocupado} onClick={() => abrir(null)} className="p-3 underline">Cancelar</button>
      {error && <p role="alert" className="text-red-800">{error}</p>}
    </form>
  );
}
