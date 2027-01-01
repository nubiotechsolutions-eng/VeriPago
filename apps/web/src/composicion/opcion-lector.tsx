"use client";

import { useEffect, useSyncExternalStore } from "react";
import { enAppAndroid } from "../compartido/ui/app-android";
import { Icono } from "../compartido/ui/iconos";
import { OPCION } from "../compartido/ui/opcion-menu";
import { recordarSeccion } from "../compartido/ui/seccion-inicial";
import { abrirLector } from "../compartido/vinculacion/app-android";

const nunca = () => () => {};

/** El lector de este celular, solo en la app de Android y solo para el administrador. */
export function OpcionLector() {
  const enApp = useSyncExternalStore(nunca, enAppAndroid, () => false);
  return enApp && <a href={abrirLector(location.origin)} className={OPCION}><Icono nombre="pagos" />Lector de Yapes</a>;
}

export function RecordarPanel() {
  useEffect(() => recordarSeccion("panel"), []);
  return null;
}
