"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";

export type ResultadoIngreso = "ok" | "datos_incorrectos" | "correo_sin_confirmar" | "demasiados_intentos" | "sin_conexion";

const MENSAJES: Record<Exclude<ResultadoIngreso, "ok">, string> = {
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

  // Antes de cargar del todo, un toque recargaría la página y borraría lo escrito.
  const listo = useSyncExternalStore(sinCambios, () => true, () => false);

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    setError("");
    setOcupado(true);
    const resultado = await ingresar(String(datos.get("correo")).trim(), String(datos.get("clave")));
    if (resultado === "ok") return alEntrar();
    setError(MENSAJES[resultado]);
    setOcupado(false);
  };

  const campo = "mt-1 w-full rounded-lg border-2 border-stone-500 bg-white p-3 text-lg";
  return (
    // "post" evita que la clave llegue a la dirección si aún no cargó la página.
    <form method="post" onSubmit={enviar} className="mt-6 space-y-4">
      <div>
        <label htmlFor="correo" className="font-semibold">Correo</label>
        <input id="correo" name="correo" type="email" autoComplete="username" required className={campo} />
      </div>
      <div>
        <label htmlFor="clave" className="font-semibold">Contraseña</label>
        <input id="clave" name="clave" type="password" autoComplete="current-password" required className={campo} />
      </div>
      <p role="alert" className="min-h-6 text-red-800">{error}</p>
      <button disabled={ocupado || !listo} className="w-full rounded-lg bg-green-900 p-4 text-lg font-semibold text-white disabled:opacity-60">
        {ocupado ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
