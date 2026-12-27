"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { Icono } from "../../../compartido/ui/iconos";

export type ResultadoIngreso = { esperaSegundos: number } | "ok" | "datos_incorrectos" | "correo_sin_confirmar" | "demasiados_intentos" | "sin_conexion";

const MENSAJES: Record<Exclude<ResultadoIngreso, "ok" | object>, string> = {
  datos_incorrectos: "Correo o contraseña incorrectos.",
  correo_sin_confirmar: "Confirma tu correo antes de ingresar.",
  demasiados_intentos: "Demasiados intentos. Espera unos minutos.",
  sin_conexion: "No se pudo conectar. Intenta otra vez.",
};

const sinCambios = () => () => {};

type Propiedades = {
  ingresar: (correo: string, clave: string) => Promise<ResultadoIngreso>;
  alEntrar: () => void;
};

export function FormularioIngreso({ ingresar, alEntrar }: Propiedades) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [visible, setVisible] = useState(false);
  const [espera, setEspera] = useState(0);

  // El bloqueo lo decide el servidor: recargar la página no lo quita.
  useEffect(() => {
    if (espera <= 0) return;
    const reloj = setTimeout(() => setEspera(espera - 1), 1000);
    return () => clearTimeout(reloj);
  }, [espera]);

  // Antes de cargar del todo, un toque recargaría la página y borraría lo escrito.
  const listo = useSyncExternalStore(sinCambios, () => true, () => false);

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    setError("");
    setOcupado(true);
    const resultado = await ingresar(String(datos.get("correo")).trim(), String(datos.get("clave")));
    if (resultado === "ok") return alEntrar();
    if (typeof resultado === "object") {
      setEspera(resultado.esperaSegundos);
      setError("Bloqueado por varios intentos fallidos. Espera o pide al administrador que te desbloquee.");
    } else setError(MENSAJES[resultado]);
    setOcupado(false);
  };

  const campo = "w-full rounded-lg border-2 border-slate-400 bg-superficie py-3 pl-11 text-lg";
  const icono = "pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-600";
  return (
    // "post" evita que la clave llegue a la dirección si aún no cargó la página.
    <form method="post" onSubmit={enviar} className="mt-6 space-y-4">
      <div>
        <label htmlFor="correo" className="font-semibold">Correo electrónico</label>
        <div className="relative mt-1">
          <Icono nombre="persona" className={icono} />
          <input id="correo" name="correo" type="email" autoComplete="username" required className={`${campo} pr-3`} />
        </div>
      </div>
      <div>
        <label htmlFor="clave" className="font-semibold">Contraseña</label>
        <div className="relative mt-1">
          <Icono nombre="candado" className={icono} />
          <input id="clave" name="clave" type={visible ? "text" : "password"} autoComplete="current-password" required className={`${campo} pr-12`} />
          <button
            type="button" onClick={() => setVisible(!visible)} aria-pressed={visible} aria-label="Mostrar lo escrito"
            className="absolute inset-y-0 right-0 px-3 text-slate-600"
          >
            <Icono nombre={visible ? "ojoCerrado" : "ojo"} />
          </button>
        </div>
      </div>
      <details>
        <summary className="cursor-pointer font-semibold text-marca">¿Olvidaste tu contraseña?</summary>
        <p className="mt-1 text-slate-600">Escribe a quien te dio el acceso y pide una contraseña temporal. Al ingresar crearás una nueva.</p>
      </details>
      <p role="alert" className="min-h-6 text-red-800">{error}</p>
      {espera > 0 && <p className="text-slate-600">Podrás intentar en {Math.floor(espera / 60)}:{String(espera % 60).padStart(2, "0")}.</p>}
      <button disabled={ocupado || !listo} className="w-full rounded-lg bg-boton p-4 text-lg font-semibold text-white hover:bg-boton-fuerte disabled:opacity-60">
        {ocupado ? "Ingresando…" : "Ingresar a mi negocio"}
      </button>
    </form>
  );
}
