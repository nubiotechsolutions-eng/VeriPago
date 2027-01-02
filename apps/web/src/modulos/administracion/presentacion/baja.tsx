"use client";

import { useState } from "react";
import { BOTON, BOTON_ALERTA, BOTON_NEUTRO, BOTON_PELIGRO, BOTON_SECUNDARIO } from "../../../compartido/ui/botones";
import { Campo } from "../../../compartido/ui/campo";
import { MensajeError } from "../../../compartido/ui/mensaje-error";
import { useAccion } from "../../../compartido/ui/usar-accion";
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
  const { ocupado, error, avisar, ejecutar } = useAccion();

  const abrir = (nuevo: Paso | null) => {
    setPaso(nuevo);
    setMotivo("");
    setNombre("");
    avisar("");
  };
  const enviar = (elegido: Paso) => elegido === "eliminar"
    ? ejecutar(() => acciones.eliminar(negocio.id, nombre, motivo), (r) => {
      abrir(null);
      alEliminar(r.cuentas);
    })
    : ejecutar(() => acciones[elegido](negocio.id, motivo), () => abrir(null));

  const pasos: Paso[] = negocio.estado === "suspendido" ? ["reactivar", "eliminar"] : ["desactivar"];
  if (!paso) {
    return (
      <div className="mt-2 flex flex-wrap gap-3 border-t border-slate-200 pt-2">
        {pasos.map((p) => (
          <button key={p} type="button" onClick={() => abrir(p)} className={p === "reactivar" ? BOTON_SECUNDARIO : BOTON_PELIGRO}>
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
        void enviar(paso);
      }}
    >
      <p>{TEXTO[paso].explicacion}</p>
      <Campo etiqueta="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} required maxLength={500} autoComplete="off" />
      {paso === "eliminar" && (
        <Campo etiqueta={`Escribe "${negocio.nombre}" para confirmar`} value={nombre} onChange={(e) => setNombre(e.target.value)} required autoComplete="off" />
      )}
      <button
        disabled={ocupado || !motivo.trim() || (paso === "eliminar" && nombre.trim() !== negocio.nombre.trim())}
        className={peligro ? BOTON_ALERTA : BOTON}
      >
        {ocupado ? "Un momento…" : TEXTO[paso].confirmar}
      </button>
      <button type="button" disabled={ocupado} onClick={() => abrir(null)} className={`${BOTON_NEUTRO} ml-2`}>Cancelar</button>
      <MensajeError texto={error} />
    </form>
  );
}
