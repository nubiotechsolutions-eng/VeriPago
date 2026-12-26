"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../compartido/base-de-datos/tipos";
import { Caja } from "../modulos/caja";
import { crearCajaSupabase } from "../modulos/caja/infraestructura/caja-supabase";

let cliente: SupabaseClient<Database> | undefined;

// Clave de guardado propia: no se mezcla con la sesión del dueño.
const fuente = crearCajaSupabase(
  () =>
    (cliente ??= createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { storageKey: "veripago-caja" } },
    )),
);

export const CajaConectada = () => <Caja fuente={fuente} />;
