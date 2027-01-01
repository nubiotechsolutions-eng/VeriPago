import type { ReactNode } from "react";
import { Logo } from "./marca";
import { TARJETA } from "./tarjeta";

/** Tarjeta centrada con el logo: inicio, ingreso, contraseña y vinculación de la caja. */
export function Entrada({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-linear-to-b from-marca-suave to-fondo p-4">
      <Logo />
      <div className={`${TARJETA} mt-6 w-full max-w-md p-6`}>
        <h1 className="text-2xl font-bold text-tinta">{titulo}</h1>
        {texto && <p className="mt-1 text-slate-600">{texto}</p>}
        {children}
      </div>
    </main>
  );
}
