"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../compartido/base-de-datos/tipos";
import { CON_TURNOS } from "../compartido/config/producto";
import { Caja } from "../modulos/caja";
import { crearCajaSupabase } from "../modulos/caja/infraestructura/caja-supabase";
import { lectorFoto } from "../modulos/caja/infraestructura/lector-foto";
import { TurnoCaja } from "../modulos/turnos";
import { crearTurnoSupabase } from "../modulos/turnos/infraestructura/turno-supabase";
import { Avisos } from "./avisos-navegador";

let cliente: SupabaseClient<Database> | undefined;

// Clave de guardado propia: no se mezcla con la sesión del dueño.
const obtener = () =>
  (cliente ??= createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { storageKey: "veripago-caja" } },
  ));
const fuente = crearCajaSupabase(obtener);
const turno = crearTurnoSupabase(obtener);

export const CajaConectada = ({ clavePush }: { clavePush: string }) => <Caja fuente={fuente} lector={lectorFoto} avisos={<Avisos alcance="/caja" clave={clavePush} obtener={obtener} />} {...(CON_TURNOS && { cierre: (p) => <TurnoCaja fuente={turno} {...p} /> })} />;
