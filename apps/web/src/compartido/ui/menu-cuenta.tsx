"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useDescargarApp } from "./descargar-app";
import { Icono } from "./iconos";
import { OPCION } from "./opcion-menu";

/** El círculo de la barra: al tocarlo muestra las opciones de la cuenta. */
export function MenuCuenta({ correo, opciones, salir, saliendo }: { correo: string; opciones?: ReactNode; salir: () => void; saliendo: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const { descargar, ventana } = useDescargarApp();

  useEffect(() => {
    if (!abierto) return;
    const alTocar = (e: PointerEvent) => !menu.current?.contains(e.target as Node) && setAbierto(false);
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierto(false);
      boton.current?.focus();
    };
    document.addEventListener("pointerdown", alTocar);
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.removeEventListener("pointerdown", alTocar);
      document.removeEventListener("keydown", alTeclear);
    };
  }, [abierto]);

  return (
    <div ref={menu} className="relative">
      <button
        ref={boton} type="button" onClick={() => setAbierto(!abierto)} aria-expanded={abierto} aria-label="Mi cuenta"
        className="flex size-10 items-center justify-center rounded-full bg-boton text-lg font-bold uppercase text-white hover:bg-boton-fuerte"
      >
        {correo ? correo[0] : <Icono nombre="persona" />}
      </button>
      {abierto && (
        <div role="group" aria-label="Opciones de la cuenta" className="absolute right-0 top-12 z-30 w-64 overflow-hidden rounded-xl border border-borde bg-superficie shadow-xl">
          {correo && <p className="truncate border-b border-borde px-4 py-3 text-sm text-slate-600">{correo}</p>}
          {descargar && (
            <button type="button" onClick={() => { setAbierto(false); descargar(); }} className={OPCION}><Icono nombre="descargar" />Descargar app</button>
          )}
          {opciones}
          <button type="button" onClick={salir} disabled={saliendo} className={OPCION}><Icono nombre="salir" />{saliendo ? "Cerrando…" : "Cerrar sesión"}</button>
        </div>
      )}
      {ventana}
    </div>
  );
}
