"use client";

import { useState } from "react";
import { NOMBRE_PRODUCTO } from "../../../compartido/config/producto";
import { BOTON } from "../../../compartido/ui/campo";
import { Copiable } from "../../../compartido/ui/copiable";
import { TARJETA } from "../../../compartido/ui/tarjeta";
import { mostrarCodigo } from "../../../compartido/vinculacion/codigo";
import type { CodigoPendiente } from "../dominio/panel";

export type CrearCodigoCaja = (sucursalId: string, nombre: string) => Promise<{ error: string } | null>;

const enlaceWhatsapp = (nombre: string, { codigo, enlace }: { codigo: string; enlace: string }) =>
  `https://wa.me/?text=${encodeURIComponent(`Abre ${NOMBRE_PRODUCTO} para "${nombre}": ${enlace}\nCódigo: ${mostrarCodigo(codigo)}\nSirve para un solo equipo.`)}`;

/** Siempre a la vista: los códigos sin usar se leen de la base, no de esta pestaña. */
export function VincularCaja({ sucursalId, sugerido, codigos, crear }: { sucursalId: string; sugerido: string; codigos: CodigoPendiente[]; crear: CrearCodigoCaja }) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const generar = async (nombre: string) => {
    setOcupado(true);
    setError("");
    const r = await crear(sucursalId, nombre).catch(() => ({ error: "No se pudo crear el código. Intenta otra vez." }));
    if (r) setError(r.error);
    setOcupado(false);
  };

  return (
    <section aria-label="Códigos para tus vendedores" className={`${TARJETA} p-4 lg:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-tinta">Códigos para tus vendedores</h3>
        <a href="/caja" target="_blank" rel="noreferrer" className="rounded-lg border-2 border-marca px-4 py-2 font-semibold text-marca hover:bg-marca-suave">Ir a la caja</a>
      </div>
      <p className="text-slate-600">
        Crea uno por cada vendedor que verá los pagos de este local en su celular. Todos ven los mismos pagos.
        El código no vence, se usa una sola vez y luego desaparece de aquí.
      </p>
      <ul className="mt-3 grid gap-3 lg:grid-cols-2">
        {codigos.map((c) => (
          <li key={c.id} className="rounded-lg bg-slate-100 p-4">
            <p className="font-semibold">{c.nombre}</p>
            {c.acceso ? (
              <>
                <p className="font-mono text-2xl font-bold tracking-widest text-tinta">{mostrarCodigo(c.acceso.codigo)}</p>
                {/* eslint-disable-next-line @next/next/no-img-element -- imagen generada en el momento */}
                <img src={c.acceso.qr} alt="Código QR para vincular la caja" width={180} height={180} className="my-3 rounded-lg" />
                <a href={enlaceWhatsapp(c.nombre, c.acceso)} target="_blank" rel="noreferrer" className={`${BOTON} block text-center`}>Enviar por WhatsApp</a>
                <Copiable etiqueta="Enlace para el vendedor" valor={c.acceso.enlace} />
                <a href={c.acceso.enlace} target="_blank" rel="noreferrer" className="mt-1 inline-block p-2 pl-0 font-semibold text-marca underline">Abrir la caja en este equipo</a>
              </>
            ) : (
              <p>Se creó con una versión anterior y no se puede mostrar. Crea otro con el mismo nombre: lo reemplaza.</p>
            )}
          </li>
        ))}
      </ul>
      <form className="mt-4 flex flex-wrap items-end gap-2" action={(datos) => generar(String(datos.get("nombre")))}>
        <label className="grow font-semibold">
          Nombre del vendedor o de la caja
          <input key={sugerido} name="nombre" defaultValue={sugerido} required maxLength={80} className="mt-1 block w-full rounded-lg border-2 border-slate-400 bg-white p-2 font-normal" />
        </label>
        <button disabled={ocupado} className={BOTON}>{ocupado ? "Creando…" : "Crear código"}</button>
      </form>
      {error && <p role="alert" className="mt-2 text-red-800">{error}</p>}
    </section>
  );
}
