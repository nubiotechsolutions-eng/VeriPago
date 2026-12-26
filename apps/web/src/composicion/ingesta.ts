import { createClient } from "@supabase/supabase-js";
import type { Database } from "../compartido/base-de-datos/tipos";
import { crearRutaSenal } from "../modulos/dispositivos";
import { crearControlarAcceso } from "../modulos/dispositivos/aplicacion/controlar-acceso";
import { crearDispositivosSupabase } from "../modulos/dispositivos/infraestructura/dispositivos-supabase";
import { crearRutaAvisos, crearRutaMacrodroid, interpreteYape } from "../modulos/pagos";
import { crearRegistrarAviso } from "../modulos/pagos/aplicacion/registrar-aviso";
import { crearAvisosSupabase } from "../modulos/pagos/infraestructura/avisos-supabase";
import { validarEntorno } from "./entorno";

const entorno = validarEntorno(process.env);

// Usa la clave secreta: este archivo solo puede importarse desde rutas de API.
const cliente = createClient<Database>(entorno.NEXT_PUBLIC_SUPABASE_URL, entorno.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const dispositivos = crearDispositivosSupabase(cliente);
const controlar = crearControlarAcceso(dispositivos, dispositivos);
const registrar = crearRegistrarAviso([interpreteYape], crearAvisosSupabase(cliente));

export const recibirAviso = crearRutaAvisos(controlar, registrar);
export const recibirMacrodroid = crearRutaMacrodroid(controlar, registrar);
export const recibirSenal = crearRutaSenal(controlar, dispositivos);
