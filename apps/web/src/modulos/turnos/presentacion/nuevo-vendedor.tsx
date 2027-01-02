"use client";

import { BOTON } from "../../../compartido/ui/botones";
import { Campo } from "../../../compartido/ui/campo";
import { MensajeError } from "../../../compartido/ui/mensaje-error";
import { useAccion } from "../../../compartido/ui/usar-accion";


export type CrearVendedor = (sucursalId: string, nombre: string) => Promise<{ error: string } | null>;

export function NuevoVendedor({ sucursalId, crear }: { sucursalId: string; crear: CrearVendedor }) {
  const { ocupado, error, ejecutar } = useAccion("No se pudo agregar. Intenta otra vez.");
  return (
    <form
      className="mt-4 flex flex-wrap items-end gap-2 border-t border-borde pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        const formulario = e.currentTarget;
        void ejecutar(() => crear(sucursalId, String(new FormData(formulario).get("nombre"))), () => formulario.reset());
      }}
    >
      <div className="grow"><Campo etiqueta="Nombre del vendedor" name="nombre" required maxLength={80} autoComplete="off" /></div>
      <button disabled={ocupado} className={`${BOTON} min-h-[52px]`}>Agregar</button>
      <MensajeError texto={error} className="w-full" />
    </form>
  );
}
