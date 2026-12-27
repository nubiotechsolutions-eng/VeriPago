/** Provisional, igual que el prototipo. Se fija en la Fase 5 con equipos reales. */
const MINUTOS_SIN_SENAL = 12;

export type EstadoLector = { nivel: "bien" | "mal" | "gris"; estado: "Activo" | "Sin señal" | "Sin vincular"; minutos: number | null };

export function estadoLector(lector: { ultimaSenalEn: string | null } | null, ahora: string): EstadoLector {
  if (!lector) return { nivel: "gris", estado: "Sin vincular", minutos: null };
  if (!lector.ultimaSenalEn) return { nivel: "gris", estado: "Sin señal", minutos: null };
  const minutos = Math.floor((Date.parse(ahora) - Date.parse(lector.ultimaSenalEn)) / 60_000);
  return minutos > MINUTOS_SIN_SENAL ? { nivel: "mal", estado: "Sin señal", minutos } : { nivel: "bien", estado: "Activo", minutos };
}
