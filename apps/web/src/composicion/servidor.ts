import { createClient } from "@supabase/supabase-js";
import type { Database } from "../compartido/base-de-datos/tipos";
import { validarEntorno } from "./entorno";

export const entorno = validarEntorno(process.env);

const sinSesion = { auth: { persistSession: false, autoRefreshToken: false } };

/** Usa la clave secreta. No importar desde componentes de cliente. */
export const clienteServidor = createClient<Database>(
  entorno.NEXT_PUBLIC_SUPABASE_URL, entorno.SUPABASE_SECRET_KEY, sinSesion,
);
export const crearClientePublico = () =>
  createClient<Database>(entorno.NEXT_PUBLIC_SUPABASE_URL, entorno.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, sinSesion);
