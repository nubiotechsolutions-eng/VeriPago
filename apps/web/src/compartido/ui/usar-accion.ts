import { useState } from "react";
import { esFallo, intentar, type Fallo } from "../acciones/intentar";

/** Todo botón o formulario que pide algo al servidor: bloquea mientras espera y muestra el error. */
export function useAccion(siFalla = "No se pudo completar. Intenta otra vez.") {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function ejecutar<R>(accion: () => Promise<R>, alTerminar?: (resultado: Exclude<R, Fallo>) => void) {
    setError("");
    setOcupado(true);
    const resultado = await intentar(accion, siFalla);
    setOcupado(false);
    if (esFallo(resultado)) setError(resultado.error);
    else alTerminar?.(resultado as Exclude<R, Fallo>);
  }
  return { ocupado, error, avisar: setError, ejecutar };
}
