"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useMemo } from "react";
import type { Database } from "../compartido/base-de-datos/tipos";
import { ActivarAvisos, crearControlAvisos, OpcionAvisos, type ControlAvisos } from "../modulos/notificaciones";
import { crearEquipoNavegador } from "../modulos/notificaciones/infraestructura/equipo-navegador";
import { crearClienteNavegador } from "./cliente-navegador";

type Props = { alcance: "/caja" | "/panel"; clave: string; obtener: () => SupabaseClient<Database> };

const crearControl = ({ alcance, clave, obtener }: Props) => crearControlAvisos(crearEquipoNavegador(alcance, clave, async (s) => {
  const { error } = await obtener().rpc("guardar_suscripcion", { p_destino: s.destino, p_clave: s.clave, p_secreto: s.secreto });
  if (error) throw new Error(`No se pudo anotar el equipo (${error.code})`);
}));

export function Avisos({ alcance, clave, obtener }: Props) {
  return <ActivarAvisos control={useMemo(() => crearControl({ alcance, clave, obtener }), [alcance, clave, obtener])} />;
}

// Uno solo para el panel: lo usan a la vez el recuadro de Inicio y el menú.
let delPanel: ControlAvisos | undefined;
const controlPanel = (clave: string) => (delPanel ??= crearControl({ alcance: "/panel", clave, obtener: crearClienteNavegador }));

export const AvisosPanel = ({ clave }: { clave: string }) => <ActivarAvisos control={controlPanel(clave)} />;
export const OpcionAvisosPanel = ({ clave }: { clave: string }) => <OpcionAvisos control={controlPanel(clave)} />;
