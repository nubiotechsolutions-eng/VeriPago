"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { BOTON, BOTON_NEUTRO, BOTON_SECUNDARIO } from "./botones";
import { Icono } from "./iconos";

const direccion = (ruta: string, formulario: HTMLFormElement) => {
  const datos = [...new FormData(formulario)].filter((par): par is [string, string] => typeof par[1] === "string" && par[1] !== "");
  return `${ruta}?${new URLSearchParams(datos)}`;
};

/**
 * Una lista se aplica al elegirla. Las fechas y el texto esperan a Buscar: se escriben por partes.
 * En celular empieza cerrado si no hay filtros puestos.
 */
export function FormularioFiltros({ ruta, activos, children }: { ruta: string; activos: number; children: ReactNode }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(activos > 0);
  return (
    <>
      <button type="button" aria-expanded={abierto} onClick={() => setAbierto(!abierto)} className={`${BOTON_SECUNDARIO} mt-3 w-full lg:hidden`}>
        <span className="flex items-center justify-center gap-2"><Icono nombre="filtros" />{abierto ? "Ocultar filtros" : "Más filtros"}</span>
      </button>
      <form
        action={ruta} className={`mt-4 grid grid-cols-2 items-end gap-3 lg:grid-cols-6 ${abierto ? "" : "max-lg:hidden"}`}
        onChange={(x) => x.target instanceof HTMLSelectElement && router.push(direccion(ruta, x.currentTarget))}
        onSubmit={(x) => {
          x.preventDefault();
          router.push(direccion(ruta, x.currentTarget));
        }}
      >
        {children}
        <button className={BOTON}>Buscar</button>
        {activos > 0 && <Link href={ruta} className={`${BOTON_NEUTRO} min-h-12 lg:px-2`}>Quitar filtros</Link>}
      </form>
    </>
  );
}
