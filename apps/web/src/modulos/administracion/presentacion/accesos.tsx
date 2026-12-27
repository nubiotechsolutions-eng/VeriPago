"use client";

import { useState } from "react";
import { BOTON } from "../../../compartido/ui/campo";
import { Copiable } from "../../../compartido/ui/copiable";
import { mostrarCodigo } from "../../../compartido/vinculacion/codigo";
import type { AccesosSucursal } from "../aplicacion/puertos";

export type AccionesAccesos = {
  verAccesos: (negocioId: string) => Promise<{ error: string } | { sucursales: AccesosSucursal[] }>;
  crearCodigo: (negocioId: string, sucursalId: string, nombre: string) => Promise<{ error: string } | { sucursales: AccesosSucursal[] }>;
};

export function Accesos({ negocioId, desactivado, acciones }: { negocioId: string; desactivado: boolean; acciones: AccionesAccesos }) {
  const [sucursales, setSucursales] = useState<AccesosSucursal[] | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const pedir = async (accion: () => ReturnType<AccionesAccesos["verAccesos"]>) => {
    setOcupado(true);
    setError("");
    try {
      const r = await accion();
      if ("error" in r) setError(r.error);
      else setSucursales(r.sucursales);
    } catch {
      setError("No se pudo completar. Intenta otra vez.");
    }
    setOcupado(false);
  };

  return (
    <div className="mt-2 border-t border-slate-200 pt-2">
      <button
        type="button" disabled={ocupado} aria-expanded={sucursales !== null}
        onClick={() => (sucursales ? setSucursales(null) : void pedir(() => acciones.verAccesos(negocioId)))}
        className="p-2 pl-0 font-semibold text-marca underline disabled:opacity-60"
      >
        {sucursales ? "Ocultar accesos" : "Ver accesos y códigos"}
      </button>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {sucursales?.map((s) => (
        <section key={s.id} aria-label={`Accesos de ${s.nombre}`} className="mt-2 rounded-lg bg-slate-100 p-4">
          <h3 className="text-lg font-bold">{s.nombre}</h3>

          <h4 className="mt-3 font-semibold">Celular que recibe los Yapes</h4>
          {s.conexion ? (
            <>
              <Copiable etiqueta="Dirección para los avisos (POST)" valor={s.conexion.urlAviso} />
              <Copiable etiqueta="Dirección para la señal, cada 5 minutos (POST)" valor={s.conexion.urlSenal} />
              <Copiable etiqueta="Encabezado Authorization" valor={`Bearer ${s.conexion.credencial}`} />
            </>
          ) : (
            <p>{s.conCelular ? "Se vinculó con un sistema anterior y su credencial no se puede mostrar. Sigue funcionando." : "Todavía no hay un celular vinculado."}</p>
          )}

          <h4 className="mt-4 font-semibold">Vendedores vinculados</h4>
          <p>{s.cajas.length > 0 ? `${s.cajas.join(", ")}. Siguen vinculados hasta que se quiten: no necesitan otro código.` : "Ninguno."}</p>

          <h4 className="mt-4 font-semibold">Códigos sin usar</h4>
          {s.codigos.length === 0 && <p>Ninguno.</p>}
          <ul>
            {s.codigos.map((c) => (
              <li key={c.id} className="mt-2 rounded-lg border border-borde bg-superficie p-3">
                <p className="font-semibold">{c.nombre}</p>
                {c.acceso ? (
                  <>
                    <p className="font-mono text-2xl font-bold tracking-widest">{mostrarCodigo(c.acceso.codigo)}</p>
                    {/* eslint-disable-next-line @next/next/no-img-element -- imagen generada en el momento */}
                    <img src={c.acceso.qr} alt={`Código QR de ${c.nombre}`} width={180} height={180} className="my-2" />
                    <Copiable etiqueta="Enlace para el vendedor" valor={c.acceso.enlace} />
                  </>
                ) : (
                  <p>Se creó antes de esta mejora y no se puede mostrar. Crea otro con el mismo nombre: reemplaza a este.</p>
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
