"use client";

import { useEffect, useState, type FormEvent } from "react";
import { leerCodigo, mostrarCodigo } from "../../../compartido/vinculacion/codigo";
import type { FuenteCaja } from "../aplicacion/puertos";
import { LectorQr } from "./lector-qr";

export function Vincular({ fuente, alTocar, alVincular }: { fuente: FuenteCaja; alTocar: () => void; alVincular: () => void }) {
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [camara, setCamara] = useState(false);

  useEffect(() => {
    // El QR abre esta página con el código. Se quita de la dirección enseguida.
    const recibir = () => {
      const recibido = leerCodigo(window.location.hash);
      if (!recibido) return;
      window.history.replaceState(null, "", window.location.pathname);
      setCodigo(mostrarCodigo(recibido));
    };
    recibir();
    window.addEventListener("hashchange", recibir);
    return () => window.removeEventListener("hashchange", recibir);
  }, []);

  const vincular = async (texto: string) => {
    const limpio = leerCodigo(texto);
    if (!limpio) return setError("El código tiene 10 letras y números. Revísalo.");
    setError("");
    setOcupado(true);
    try {
      const resultado = await fuente.vincular(limpio);
      if (resultado === "vinculada") return alVincular();
      setError(
        resultado === "codigo_invalido"
          ? "Este código no sirve, ya se usó o venció. Pide uno nuevo al dueño."
          : "Demasiados intentos. Espera un minuto.",
      );
    } catch {
      setError("No hay conexión. Revisa el internet e intenta otra vez.");
    }
    setOcupado(false);
  };

  return (
    <main className="mx-auto max-w-md p-5 pt-[10vh]">
      <h1 className="text-3xl font-bold">Caja del vendedor</h1>
      <p className="mt-2 text-lg text-stone-700">Verás los Yapes de hoy apenas lleguen.</p>

      <form
        className="mt-6"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          alTocar();
          void vincular(codigo);
        }}
      >
        <label htmlFor="codigo" className="font-semibold">Código de la caja</label>
        <input
          id="codigo" value={codigo} onChange={(e) => setCodigo(e.target.value)} required
          autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCDE-FGHJK"
          aria-describedby="error-codigo"
          className="mt-1 w-full rounded-lg border-2 border-stone-500 bg-white p-4 font-mono text-2xl uppercase tracking-widest"
        />
        <p id="error-codigo" role="alert" className="min-h-7 pt-1 text-red-800">{error}</p>
        <button disabled={ocupado} className="mt-2 w-full rounded-lg bg-green-900 p-4 text-lg font-semibold text-white disabled:opacity-60">
          {ocupado ? "Entrando…" : "Entrar y activar sonido"}
        </button>
      </form>
      {camara ? (
        <LectorQr
          alCerrar={() => setCamara(false)}
          alLeer={(leido) => {
            setCamara(false);
            setCodigo(mostrarCodigo(leido));
            void vincular(leido);
          }}
        />
      ) : (
        <button type="button" onClick={() => {
            alTocar();
            setCamara(true);
          }} className="mt-3 w-full p-3 text-lg font-semibold text-green-900 underline">
          Escanear QR
        </button>
      )}
    </main>
  );
}
