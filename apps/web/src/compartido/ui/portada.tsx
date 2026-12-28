import Link from "next/link";
import type { ReactNode } from "react";
import { NOMBRE_PRODUCTO } from "../config/producto";
import { BotonTema } from "./boton-tema";
import { DescargarApp } from "./descargar-app";
import { Icono } from "./iconos";
import { LogoAbierto, Ondas } from "./marca";

const VENTAJAS = [
  ["Avisos en vivo", "Mira cada Yape en segundos."],
  ["Control de tus pagos", "Mira cuáles se atendieron y quién lo hizo."],
  ["Cuenta protegida", "El vendedor nunca ve tu saldo ni tu banco."],
];
const PESTANAS = [
  { texto: "Administrador", destino: "/ingresar" },
  { texto: "Vendedor", destino: "/caja" },
] as const;

/** Una sola pantalla de ingreso: al cambiar de pestaña solo cambia el formulario. */
export function Portada({ actual, titulo, texto, children }: { actual: "/ingresar" | "/caja"; titulo: string; texto: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-superficie lg:grid lg:grid-cols-2">
      <aside className="hidden flex-col justify-between gap-6 overflow-hidden bg-portada py-8 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <div className="px-8 xl:px-12">
          <p className="flex items-center gap-3 text-2xl font-bold"><Ondas enBlanco className="h-9" />{NOMBRE_PRODUCTO}</p>
          <p className="mt-8 text-3xl font-bold leading-tight xl:text-4xl">¡Aviso en segundos, sin dar acceso a tu cuenta!</p>
          <p className="mt-3 text-lg">Tus vendedores ven cada pago en su pantalla y tu cuenta sigue siendo solo tuya.</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- ilustración propia, ya optimizada */}
        <img src="/ingreso.webp" alt="" width={1344} height={563} className="w-full" />
        <ul className="space-y-2 px-8 xl:px-12">
          {VENTAJAS.map(([nombre, detalle]) => (
            <li key={nombre} className="flex gap-2"><Icono nombre="listo" className="mt-0.5 size-5 text-exito-vivo" /><span><strong>{nombre}</strong> · {detalle}</span></li>
          ))}
        </ul>
      </aside>
      {/* Altura mínima fija arriba: las pestañas no saltan al cambiar de formulario. */}
      <main className="relative flex min-h-dvh flex-col items-center p-6 pt-10 lg:pt-[5vh]">
        <BotonTema className="absolute right-4 top-4" />
        <div className="w-full max-w-md">
          <div className="text-center"><LogoAbierto /></div>
          <nav aria-label="Tipo de ingreso" className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {PESTANAS.map((p) => (
              <Link
                key={p.destino} href={p.destino} replace aria-current={p.destino === actual ? "page" : undefined}
                className={`rounded-lg p-3 text-center font-semibold ${p.destino === actual ? "bg-superficie text-marca shadow-sm" : "text-slate-700 hover:text-tinta"}`}
              >
                {p.texto}
              </Link>
            ))}
          </nav>
          <h1 className="mt-6 text-center text-2xl font-bold text-tinta">{titulo}</h1>
          <p className="mt-1 text-center text-slate-600">{texto}</p>
          {children}
          <DescargarApp className="mt-6 w-full" />
        </div>
      </main>
    </div>
  );
}
