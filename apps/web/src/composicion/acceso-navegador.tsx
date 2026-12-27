"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { olvidarRetenidos } from "../compartido/ui/retenido";
import { CambiarClave, FormularioIngreso, type ResultadoIngreso } from "../modulos/acceso";
import { cambiarMiClave } from "./cuenta";
import { anotarIngresoFallido, esperaIngreso } from "./ingreso";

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
  // Si no se puede consultar el bloqueo, queda el límite por conexión de Supabase.
  const previa = await esperaIngreso(email).catch(() => 0);
  if (previa > 0) return { esperaSegundos: previa };
  const { error } = await crear().auth.signInWithPassword({ email, password });
  if (error && ERRORES[error.code ?? ""] === "datos_incorrectos") {
    const espera = await anotarIngresoFallido(email).catch(() => 0);
    if (espera > 0) return { esperaSegundos: espera };
  }
  return error ? (ERRORES[error.code ?? ""] ?? "sin_conexion") : "ok";
}

export function Ingreso() {
  const router = useRouter();
  return <FormularioIngreso ingresar={ingresar} alEntrar={() => router.replace("/panel")} />;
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
      type="button" disabled={ocupado} className="rounded-lg border border-slate-400 bg-white px-3 py-2 font-semibold text-tinta hover:bg-slate-50 disabled:opacity-60"
      onClick={async () => {
        setOcupado(true);
        olvidarRetenidos();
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
