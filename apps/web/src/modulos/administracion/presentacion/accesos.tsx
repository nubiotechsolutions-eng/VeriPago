"use client";

import { useState } from "react";
import { BOTON, BOTON_SECUNDARIO } from "../../../compartido/ui/botones";
import { DatosConexion } from "../../../compartido/ui/datos-conexion";
import { MensajeError } from "../../../compartido/ui/mensaje-error";
import { useAccion } from "../../../compartido/ui/usar-accion";
import { Copiable } from "../../../compartido/ui/copiable";
import { mostrarCodigo } from "../../../compartido/vinculacion/codigo";
import type { AccesosSucursal } from "../aplicacion/puertos";

export type AccionesAccesos = {
  verAccesos: (negocioId: string) => Promise<{ error: string } | { sucursales: AccesosSucursal[] }>;
  crearCodigo: (negocioId: string, sucursalId: string, nombre: string) => Promise<{ error: string } | { sucursales: AccesosSucursal[] }>;
};

export function Accesos({ negocioId, desactivado, acciones }: { negocioId: string; desactivado: boolean; acciones: AccionesAccesos }) {
  const [sucursales, setSucursales] = useState<AccesosSucursal[] | null>(null);
  const { ocupado, error, ejecutar } = useAccion();

  const pedir = (accion: () => ReturnType<AccionesAccesos["verAccesos"]>) => ejecutar(accion, (r) => setSucursales(r.sucursales));

  return (
    <div className="mt-2 border-t border-slate-200 pt-2">
      <button
        type="button" disabled={ocupado} aria-expanded={sucursales !== null}
        onClick={() => (sucursales ? setSucursales(null) : void pedir(() => acciones.verAccesos(negocioId)))}
        className={BOTON_SECUNDARIO}
      >
        {sucursales ? "Ocultar accesos" : "Ver accesos y códigos"}
      </button>
      <MensajeError texto={error} />
      {sucursales?.map((s) => (
        <section key={s.id} aria-label={`Accesos de ${s.nombre}`} className="mt-2 rounded-lg bg-slate-100 p-4">
          <h3 className="text-lg font-bold">{s.nombre}</h3>

          <h4 className="mt-3 font-semibold">Celular que recibe los Yapes</h4>
          {s.conexion ? (
            <DatosConexion {...s.conexion} />
          ) : (
            <p>{s.conCelular ? "Se vinculó con un sistema anterior y su credencial no se puede mostrar. Sigue funcionando." : "Todavía no hay un celular vinculado."}</p>
          )}

          <h4 className="mt-4 font-semibold">Vendedores vinculados</h4>
          <p>{s.cajas.length > 0 ? `${s.cajas.join(", ")}.` : "Ninguno."}</p>

          <h4 className="mt-4 font-semibold">Códigos de los vendedores</h4>
          {s.codigos.length === 0 && <p>Ninguno.</p>}
          <ul>
            {s.codigos.map((c) => (
              <li key={c.id} className="mt-2 rounded-lg border border-borde bg-superficie p-3">
                <p className="font-semibold">{c.nombre} · {c.vinculado ? "Vinculado" : "Falta vincular"}</p>
                {c.acceso ? (
                  <>
                    <p className="font-mono text-2xl font-bold tracking-widest">{mostrarCodigo(c.acceso.codigo)}</p>
                    {/* eslint-disable-next-line @next/next/no-img-element -- imagen generada en el momento */}
                    <img src={c.acceso.qr} alt={`Código QR de ${c.nombre}`} width={180} height={180} className="my-2" />
                    <Copiable etiqueta="Enlace para el vendedor" valor={c.acceso.enlace} />
                  </>
                ) : (
                  <p>Se creó antes de esta mejora y no se puede mostrar. El administrador puede darle otro con Cambiar código.</p>
                )}
              </li>
            ))}
          </ul>
          {!desactivado && (
            <form
              className="mt-3 flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const nombre = String(new FormData(e.currentTarget).get("nombre") ?? "");
                e.currentTarget.reset();
                void pedir(() => acciones.crearCodigo(negocioId, s.id, nombre));
              }}
            >
              <label className="grow font-semibold">
                Nombre del vendedor nuevo
                <input name="nombre" required maxLength={80} autoComplete="off" className="mt-1 block w-full rounded-lg border-2 border-slate-500 bg-superficie p-2 font-normal" />
              </label>
              <button disabled={ocupado} className={BOTON}>Crear código</button>
            </form>
          )}
        </section>
      ))}
    </div>
  );
}
