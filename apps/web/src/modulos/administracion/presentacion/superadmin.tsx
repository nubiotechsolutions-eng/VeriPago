"use client";

import { useState } from "react";
import { mostrarHora } from "../../../compartido/fechas/fechas";
import { BOTON, Campo } from "../../../compartido/ui/campo";
import { Confirmar } from "../../../compartido/ui/confirmar";
import { Copiable } from "../../../compartido/ui/copiable";
import { useRetenido } from "../../../compartido/ui/retenido";
import type { NegocioAdmin } from "../aplicacion/puertos";

type Error = { error: string };
export type AccionesSuperadmin = {
  crear: (datos: { nombre: string; rubro: string; sucursal: string; correo: string }) => Promise<Error | { claveTemporal: string | null }>;
  renovarClave: (negocioId: string, duenoId: string) => Promise<Error | { claveTemporal: string }>;
};
type Entrega = { correo: string; clave: string | null };

export function Superadmin({ negocios, urlIngreso, acciones }: { negocios: NegocioAdmin[]; urlIngreso: string; acciones: AccionesSuperadmin }) {
  const [entrega, setEntrega] = useRetenido<Entrega>("alta");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const crear = async (formulario: HTMLFormElement) => {
    const datos = new FormData(formulario);
    const v = (n: string) => String(datos.get(n) ?? "").trim();
    setError("");
    setOcupado(true);
    try {
      const r = await acciones.crear({ nombre: v("nombre"), rubro: v("rubro"), sucursal: v("sucursal"), correo: v("correo") });
      if ("error" in r) setError(r.error);
      else {
        setEntrega({ correo: v("correo"), clave: r.claveTemporal });
        // Vacío, para no crear el mismo negocio otra vez por error.
        formulario.reset();
      }
    } catch {
      setError("No se pudo crear el negocio. Intenta otra vez.");
    }
    setOcupado(false);
  };

  return (
    <>
      <h1 className="mt-6 text-3xl font-bold">Negocios</h1>
      <section className="mt-4 rounded-xl border border-stone-300 bg-white p-5">
        <h2 className="text-xl font-bold">Crear negocio</h2>
        <form
          className="mt-3 grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void crear(e.currentTarget);
          }}
        >
          <Campo etiqueta="Nombre del negocio" name="nombre" required maxLength={120} />
          <Campo etiqueta="Rubro" name="rubro" maxLength={80} placeholder="Opcional" />
          <Campo etiqueta="Primera sucursal" name="sucursal" required maxLength={120} defaultValue="Principal" />
          <Campo etiqueta="Correo del dueño" name="correo" type="email" required maxLength={200} autoComplete="off" />
          <button disabled={ocupado} className={`${BOTON} sm:col-span-2`}>{ocupado ? "Creando…" : "Crear negocio"}</button>
        </form>
        {error && <p role="alert" className="mt-3 text-red-800">{error}</p>}
      </section>

      {entrega && (
        <section role="status" className="mt-4 rounded-xl border-2 border-green-900 bg-green-50 p-5">
          <h2 className="text-xl font-bold">Datos para el dueño</h2>
          {entrega.clave ? (
            <>
              <p>Copia la contraseña antes de cerrar este recuadro. El dueño deberá cambiarla al ingresar.</p>
              <Copiable etiqueta="Dirección" valor={urlIngreso} />
              <Copiable etiqueta="Correo" valor={entrega.correo} />
              <Copiable etiqueta="Contraseña temporal" valor={entrega.clave} />
            </>
          ) : (
            <p>{entrega.correo} ya tenía cuenta: ingresa con su contraseña de siempre y verá el negocio nuevo.</p>
          )}
          <button type="button" onClick={() => setEntrega(null)} className={`${BOTON} mt-4`}>{entrega.clave ? "Ya la copié" : "Entendido"}</button>
        </section>
      )}

      <ul className="mt-4 space-y-3">
        {negocios.map((n) => (
          <li key={n.id} className="rounded-xl border border-stone-300 bg-white p-5">
            <h2 className="text-lg font-bold">{n.nombre}</h2>
            <p className="text-stone-600">{[n.rubro, `estado: ${n.estado}`].filter(Boolean).join(" · ")}</p>
            <p>Sucursales: {n.sucursales} · Celulares: {n.lectores} · Cajas: {n.cajas}</p>
            <p>{n.ultimaSenalEn ? `Última señal: ${new Date(n.ultimaSenalEn).toLocaleDateString("es-PE", { timeZone: "America/Lima" })}, ${mostrarHora(n.ultimaSenalEn)}` : "Sin señal todavía"}</p>
            {n.duenos.map((d) => (
              <div key={d.id} className="mt-2 flex flex-wrap items-center justify-between border-t border-stone-200 pt-2">
                <span className="break-all">{d.correo}</span>
                <Confirmar
                  texto="Dar contraseña temporal"
                  pregunta={`La contraseña actual de ${d.correo} dejará de servir.`}
                  accion={async () => {
                    const r = await acciones.renovarClave(n.id, d.id);
                    if ("error" in r) return r;
                    setEntrega({ correo: d.correo, clave: r.claveTemporal });
                    window.scrollTo({ top: 0 });
                    return null;
                  }}
                />
              </div>
            ))}
          </li>
        ))}
      </ul>
      {negocios.length === 0 && <p className="mt-4">Todavía no hay negocios.</p>}
    </>
  );
}
