import type { SucursalInicio } from "./panel";

export type Paso = { id: "celular" | "senal" | "vendedor"; titulo: string; ayuda: string; listo: boolean; accion: { texto: string; destino: string } | null };

/** Lo que falta para recibir y validar pagos. Se marca solo con los datos reales; vacío cuando ya está todo. */
export function primerosPasos(s: Pick<SucursalInicio, "id" | "lector" | "sinVendedores">): Paso[] {
  const destino = `/panel/sucursales/${s.id}`;
  const pasos: Paso[] = [
    {
      id: "celular", titulo: "Vincula el celular que recibe los Yapes", ayuda: "Es el Android donde está tu Yape.",
      listo: s.lector !== null, accion: { texto: "Vincular celular", destino },
    },
    {
      id: "senal", titulo: "Espera su primera señal", ayuda: "Llega sola, en unos 5 minutos como máximo.",
      listo: Boolean(s.lector?.ultimaSenalEn), accion: s.lector ? { texto: "Revisar celular", destino } : null,
    },
    {
      id: "vendedor", titulo: "Agrega a tu primer vendedor", ayuda: "Validará los pagos desde su propio celular.",
      listo: !s.sinVendedores, accion: { texto: "Agregar vendedor", destino: "/panel/vendedores" },
    },
  ];
  return pasos.every((p) => p.listo) ? [] : pasos;
}
