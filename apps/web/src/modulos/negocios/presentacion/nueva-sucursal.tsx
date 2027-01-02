"use client";

import { useState } from "react";
import { BOTON } from "../../../compartido/ui/botones";
import { Campo } from "../../../compartido/ui/campo";
import { MensajeError } from "../../../compartido/ui/mensaje-error";
import { useAccion } from "../../../compartido/ui/usar-accion";
import { SELECTOR } from "../../../compartido/ui/filtro-fechas";
import { Modal } from "../../../compartido/ui/modal";

export type CrearSucursal = (negocioId: string, nombre: string, direccion: string) => Promise<{ error: string } | null>;

export function NuevaSucursal({ negocios, actual, crear }: { negocios: { id: string; nombre: string }[]; actual: string; crear: CrearSucursal }) {
  const [abierto, setAbierto] = useState(false);
  const { ocupado, error, avisar, ejecutar } = useAccion("No se pudo crear. Intenta otra vez.");

  return (
    <>
      <button type="button" onClick={() => { avisar(""); setAbierto(true); }} className={BOTON}>+ Agregar sucursal</button>
      {abierto && (
        <Modal titulo="Agregar sucursal" cerrar={() => setAbierto(false)}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const datos = new FormData(e.currentTarget);
              const v = (n: string) => String(datos.get(n));
              void ejecutar(() => crear(String(datos.get("negocio") ?? actual), v("nombre"), v("direccion")), () => setAbierto(false));
            }}
          >
            {negocios.length > 1 && (
              <label className="block font-semibold">
                ¿De qué negocio es?
                <select name="negocio" defaultValue={actual} className={SELECTOR}>
                  {negocios.map((n) => <option key={n.id} value={n.id}>{n.nombre}</option>)}
                </select>
              </label>
            )}
            <Campo etiqueta="Nombre de la sucursal" name="nombre" required maxLength={120} />
            <Campo etiqueta="Dirección" name="direccion" maxLength={200} placeholder="Opcional" />
            <p className="text-slate-600">Cada sucursal usa su propio Yape y su propio celular.</p>
            <MensajeError texto={error} />
            <button disabled={ocupado} className={`${BOTON} w-full`}>{ocupado ? "Creando…" : "Crear sucursal"}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
