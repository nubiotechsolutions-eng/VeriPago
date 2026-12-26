"use client";

import { useMemo, useSyncExternalStore } from "react";

// Datos que se entregan una sola vez (contraseña temporal, QR).
// Siguen en pantalla aunque se recargue. Solo viven en esta pestaña: se borran
// al cerrarla, al salir de la cuenta o cuando la persona confirma que los copió.
const PREFIJO = "veripago-retenido:";
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((o) => o());
const suscribir = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
};

export function useRetenido<T>(clave: string) {
  const texto = useSyncExternalStore(suscribir, () => sessionStorage.getItem(PREFIJO + clave), () => null);
  const valor = useMemo(() => (texto === null ? null : (JSON.parse(texto) as T)), [texto]);
  const guardar = (nuevo: T | null) => {
    if (nuevo === null) sessionStorage.removeItem(PREFIJO + clave);
    else sessionStorage.setItem(PREFIJO + clave, JSON.stringify(nuevo));
    avisar();
  };
  return [valor, guardar] as const;
}

export function olvidarRetenidos() {
  for (const clave of Object.keys(sessionStorage)) if (clave.startsWith(PREFIJO)) sessionStorage.removeItem(clave);
  avisar();
}
