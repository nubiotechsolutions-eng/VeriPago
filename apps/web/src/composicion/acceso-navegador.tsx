"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MenuCuenta } from "../compartido/ui/menu-cuenta";
import { olvidarRetenidos } from "../compartido/ui/retenido";
import { CambiarClave, FormularioIngreso, type ResultadoIngreso } from "../modulos/acceso";
import { OpcionAvisosPanel } from "./avisos-navegador";
import { OpcionLector } from "./opcion-lector";
import { crearClienteNavegador } from "./cliente-navegador";
import { cambiarMiClave } from "./cuenta";
import { anotarIngresoFallido, esperaIngreso } from "./ingreso";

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
  const { error } = await crearClienteNavegador().auth.signInWithPassword({ email, password });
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

function useSalir() {
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);
  const salir = async () => {
    setSaliendo(true);
    olvidarRetenidos();
    await crearClienteNavegador().auth.signOut({ scope: "local" });
    router.replace("/ingresar");
    router.refresh();
  };
  return { salir: () => void salir(), saliendo };
}

/** `clavePush`: solo en el panel. El superadmin no recibe pagos. */
export const CuentaConectada = ({ correo, clavePush }: { correo: string; clavePush?: string }) => (
  <MenuCuenta correo={correo} opciones={clavePush && <><OpcionAvisosPanel clave={clavePush} /><OpcionLector /></>} {...useSalir()} />
);

export function BotonSalir() {
  const { salir, saliendo } = useSalir();
  return (
    <button
      type="button" disabled={saliendo} onClick={salir} className="rounded-lg border border-slate-400 bg-superficie px-3 py-2 font-semibold text-tinta hover:bg-slate-50 disabled:opacity-60"
    >
      Salir
    </button>
  );
}
