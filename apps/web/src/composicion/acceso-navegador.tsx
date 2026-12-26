"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { NOMBRE_PRODUCTO } from "../compartido/config/producto";
import { CambiarClave, FormularioIngreso, VerificacionDosPasos, type DosPasos, type ResultadoIngreso } from "../modulos/acceso";
import { cambiarMiClave } from "./cuenta";

const crear = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);

const ERRORES: Record<string, ResultadoIngreso> = {
  invalid_credentials: "datos_incorrectos",
  validation_failed: "datos_incorrectos",
  email_not_confirmed: "correo_sin_confirmar",
  over_request_rate_limit: "demasiados_intentos",
};

// Se ingresa desde el navegador para que el límite de intentos sea por persona
// y no por el servidor, que comparten todos.
async function ingresar(email: string, password: string): Promise<ResultadoIngreso> {
  const { error } = await crear().auth.signInWithPassword({ email, password });
  return error ? (ERRORES[error.code ?? ""] ?? "sin_conexion") : "ok";
}

export function Ingreso() {
  const router = useRouter();
  return <FormularioIngreso ingresar={ingresar} alEntrar={() => router.replace("/panel")} />;
}

const dosPasos: DosPasos = {
  async preparar() {
    const { mfa } = crear().auth;
    const { data, error } = await mfa.listFactors();
    if (error) throw error;
    const vigente = data.totp[0];
    if (vigente) return { id: vigente.id, nuevo: null };

    // Quita intentos sin terminar: Supabase no permite repetir el nombre.
    for (const f of data.all) if (f.factor_type === "totp") await mfa.unenroll({ factorId: f.id });
    const alta = await mfa.enroll({ factorType: "totp", issuer: NOMBRE_PRODUCTO });
    if (alta.error) throw alta.error;
    return { id: alta.data.id, nuevo: { qr: alta.data.totp.qr_code, secreto: alta.data.totp.secret } };
  },
  async verificar(factorId, code) {
    return !(await crear().auth.mfa.challengeAndVerify({ factorId, code })).error;
  },
};

export function DosPasosConectado() {
  const router = useRouter();
  return <VerificacionDosPasos dosPasos={dosPasos} alVerificar={() => router.refresh()} />;
}

export function CambiarClaveConectado({ correo }: { correo: string }) {
  const router = useRouter();
  return (
    <CambiarClave
      cambiar={async (clave) => {
        const falla = await cambiarMiClave(clave);
        if (falla) return falla;
        // Sesión nueva: la anterior aún dice que falta cambiar la contraseña.
        if ((await ingresar(correo, clave)) !== "ok") return "Contraseña cambiada. Sal e ingresa otra vez.";
        router.replace("/panel");
        return null;
      }}
    />
  );
}

export function BotonSalir() {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  return (
    <button
      type="button" disabled={ocupado} className="p-2 font-semibold underline"
      onClick={async () => {
        setOcupado(true);
        await crear().auth.signOut({ scope: "local" });
        router.replace("/ingresar");
        router.refresh();
      }}
    >
      Salir
    </button>
  );
}

/** Mantiene al día el panel sin recargar la página. */
export function ActualizarPanel() {
  const router = useRouter();
  useEffect(() => {
    const reloj = setInterval(() => !document.hidden && router.refresh(), 10_000);
    return () => clearInterval(reloj);
  }, [router]);
  return null;
}
