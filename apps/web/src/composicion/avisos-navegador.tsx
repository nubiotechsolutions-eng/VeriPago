"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useMemo } from "react";
import type { Database } from "../compartido/base-de-datos/tipos";
import { ActivarAvisos } from "../modulos/notificaciones";
import { crearEquipoNavegador } from "../modulos/notificaciones/infraestructura/equipo-navegador";
import { crearClienteNavegador } from "./cliente-navegador";

type Props = { alcance: "/caja" | "/panel"; clave: string; obtener: () => SupabaseClient<Database> };

export function Avisos({ alcance, clave, obtener }: Props) {
  const equipo = useMemo(() => crearEquipoNavegador(alcance, clave, async (s) => {
    const { error } = await obtener().rpc("guardar_suscripcion", { p_destino: s.destino, p_clave: s.clave, p_secreto: s.secreto });
    if (error) throw new Error(`No se pudo anotar el equipo (${error.code})`);
  }), [alcance, clave, obtener]);
  return <ActivarAvisos equipo={equipo} />;
}

export const AvisosPanel = ({ clave }: { clave: string }) => <Avisos alcance="/panel" clave={clave} obtener={crearClienteNavegador} />;
