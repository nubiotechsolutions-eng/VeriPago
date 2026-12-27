"use client";

import { useState } from "react";
import { BOTON, Campo } from "../../../compartido/ui/campo";
import { SELECTOR } from "../../../compartido/ui/filtro-fechas";
import { Modal } from "../../../compartido/ui/modal";

export type CrearSucursal = (negocioId: string, nombre: string, direccion: string) => Promise<{ error: string } | null>;

export function NuevaSucursal({ negocios, actual, crear }: { negocios: { id: string; nombre: string }[]; actual: string; crear: CrearSucursal }) {
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  return (
    <>
      <button type="button" onClick={() => { setError(""); setAbierto(true); }} className={BOTON}>+ Agregar sucursal</button>
      {abierto && (
        <Modal titulo="Agregar sucursal" cerrar={() => setAbierto(false)}>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const datos = new FormData(e.currentTarget);
              setError("");
              setOcupado(true);
              const r = await crear(String(datos.get("negocio") ?? actual), String(datos.get("nombre")), String(datos.get("direccion")))
                .catch(() => ({ error: "No se pudo crear. Intenta otra vez." }));
              setOcupado(false);
              if (r) setError(r.error);
              else setAbierto(false);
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
            {error && <p role="alert" className="text-red-800">{error}</p>}
            <button disabled={ocupado} className={`${BOTON} w-full`}>{ocupado ? "Creando…" : "Crear sucursal"}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
