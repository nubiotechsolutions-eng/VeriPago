"use client";

import { useEffect, useState } from "react";
import { BOTON, Campo } from "../../../compartido/ui/campo";
import { Copiable } from "../../../compartido/ui/copiable";

export type FactorDosPasos = { id: string; nuevo: { qr: string; secreto: string } | null };
export type DosPasos = {
  preparar: () => Promise<FactorDosPasos>;
  verificar: (factorId: string, codigo: string) => Promise<boolean>;
};

export function VerificacionDosPasos({ dosPasos, alVerificar }: { dosPasos: DosPasos; alVerificar: () => void }) {
  const [factor, setFactor] = useState<FactorDosPasos | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let activo = true;
    dosPasos.preparar().then(
      (f) => activo && setFactor(f),
      () => activo && setError("No se pudo preparar la verificación. Recarga la página."),
    );
    return () => {
      activo = false;
    };
  }, [dosPasos]);

  return (
    <section className="mx-auto mt-8 max-w-md">
      <h1 className="text-3xl font-bold">Verificación en dos pasos</h1>
      {factor?.nuevo ? (
        <>
          <p className="mt-2">Escanea este código con una app de autenticación, como Google Authenticator, y escribe los 6 dígitos que te muestra.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- imagen generada en el momento */}
          <img src={factor.nuevo.qr} alt="Código QR para la app de autenticación" width={220} height={220} className="mx-auto my-4 bg-white p-2" />
          <Copiable etiqueta="Clave, si no puedes escanear" valor={factor.nuevo.secreto} />
        </>
      ) : (
        <p className="mt-2">Escribe los 6 dígitos de tu app de autenticación.</p>
      )}
      {factor && (
        <form
          className="mt-4 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const codigo = String(new FormData(e.currentTarget).get("codigo"));
            setError("");
            setOcupado(true);
            const correcto = await dosPasos.verificar(factor.id, codigo).catch(() => false);
            if (correcto) return alVerificar();
            setError("Código incorrecto o vencido. Usa el que se muestra ahora.");
            setOcupado(false);
          }}
        >
          <Campo etiqueta="Código de 6 dígitos" name="codigo" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
          <button disabled={ocupado} className={`${BOTON} w-full`}>Verificar</button>
        </form>
      )}
      <p role="alert" className="mt-2 text-red-800">{error}</p>
    </section>
  );
}
