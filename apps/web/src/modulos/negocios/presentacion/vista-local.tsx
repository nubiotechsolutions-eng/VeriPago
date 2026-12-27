import type { ReactNode } from "react";
import { formatearSoles } from "../../../compartido/dinero/dinero";
import { estadoLector } from "../../../compartido/lector/senal";
import { TONO } from "../../../compartido/ui/tarjeta";
import { elegirLocal, totalCentimos, type NegocioPanel, type SucursalPanel } from "../dominio/panel";
import { SelectorLocal } from "./selector-local";

type Props = { negocios: NegocioPanel[]; local: string | undefined; ahora: string; children: (negocio: NegocioPanel, sucursal: SucursalPanel | undefined) => ReactNode };

/** Común a Inicio y Configuración: un local a la vez, el mismo en las dos. */
export function VistaLocal({ negocios, local, ahora, children }: Props) {
  const primero = negocios[0];
  if (!primero) {
    return <p className="mt-6 text-lg">Tu cuenta todavía no administra ningún negocio. Escribe a quien te dio el acceso.</p>;
  }
  const { locales, actual } = elegirLocal(negocios, local);
  const negocio = actual?.negocio ?? primero;
  const nombre = (l: (typeof locales)[number]) => (negocios.length > 1 ? `${l.negocio.nombre} · ${l.sucursal.nombre}` : l.sucursal.nombre);
  // Lo que no se ve en pantalla no debe fallar en silencio.
  const porRevisar = locales.filter((l) => l !== actual && estadoLector(l.sucursal.lector, ahora).nivel === "mal");
  return (
    <>
      {actual && locales.length > 1 && (
        <SelectorLocal actual={actual.sucursal.id} locales={locales.map((l) => ({
          id: l.sucursal.id, texto: `${nombre(l)} — ${formatearSoles(totalCentimos(l.sucursal.pagos))} hoy`,
        }))} />
      )}
      {porRevisar.length > 0 && (
        <p role="alert" className={`mb-4 rounded-lg px-3 py-2 font-semibold ${TONO.mal}`}>Celular sin señal en: {porRevisar.map(nombre).join(", ")}. Elige ese local para revisarlo.</p>
      )}
      <section key={actual?.sucursal.id ?? negocio.id} className="mb-10">
        <h1 className="text-2xl font-bold text-tinta">{negocio.nombre}</h1>
        {children(negocio, actual?.sucursal)}
      </section>
    </>
  );
}
