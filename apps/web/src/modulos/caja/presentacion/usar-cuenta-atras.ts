import { useEffect, useState } from "react";

/** Segundos que faltan; al llegar a cero llama a `alTerminar`. Con `activa` en falso no corre. */
export function useCuentaAtras(segundos: number, activa: boolean, alTerminar: () => void) {
  const [faltan, setFaltan] = useState(segundos);
  useEffect(() => {
    if (!activa) return;
    const reloj = setTimeout(() => (faltan > 1 ? setFaltan(faltan - 1) : alTerminar()), 1_000);
    return () => clearTimeout(reloj);
  }, [activa, faltan, alTerminar]);
  return faltan;
}
