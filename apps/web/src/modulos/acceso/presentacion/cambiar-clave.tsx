"use client";

import { useState } from "react";
import { BOTON } from "../../../compartido/ui/botones";
import { Campo } from "../../../compartido/ui/campo";

/** Devuelve un mensaje de error, o nulo si se cambió. */
export function CambiarClave({ cambiar }: { cambiar: (clave: string) => Promise<string | null> }) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  return (
    <form
      method="post" className="mt-6 space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        const clave = String(datos.get("nueva"));
        if (clave !== datos.get("repetida")) return setError("Las contraseñas no coinciden.");
        setError("");
        setOcupado(true);
        const falla = await cambiar(clave).catch(() => "No se pudo cambiar. Intenta otra vez.");
        if (falla === null) return;
        setError(falla);
        setOcupado(false);
      }}
    >
      <Campo etiqueta="Contraseña nueva" ayuda="Al menos 12 caracteres, con letras y números." name="nueva" type="password" autoComplete="new-password" minLength={12} maxLength={72} required />
      <Campo etiqueta="Repite la contraseña" name="repetida" type="password" autoComplete="new-password" required />
      <p role="alert" className="min-h-6 text-red-800">{error}</p>
      <button disabled={ocupado} className={`${BOTON} w-full`}>Guardar contraseña</button>
    </form>
  );
}
