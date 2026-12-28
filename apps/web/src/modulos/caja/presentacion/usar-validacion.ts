import { useCallback, useEffect, useRef, useState } from "react";
import type { FuenteCaja, PagoBuscado } from "../aplicacion/puertos";
import { anunciarConfirmado } from "./sonido";
import { puedeCambiar, type Validacion } from "../dominio/validacion";

const CADA = 2_500;
/** El aviso de Yape puede tardar: se espera antes de decir que no llegó. */
const ESPERA = 45_000;

export type EstadoValidacion = { pago: PagoBuscado; buscando: boolean; resultado: Validacion | "sin_conexion" | null };

export function useValidacion(fuente: FuenteCaja, alConfirmar: (intento: string) => void) {
  const [estado, setEstado] = useState<EstadoValidacion | null>(null);
  const turno = useRef(0);
  const intento = useRef("");

  const buscar = useCallback(async (pago: PagoBuscado) => {
    const mio = ++turno.current;
    const vigente = () => turno.current === mio;
    const fin = Date.now() + ESPERA;
    setEstado({ pago, buscando: true, resultado: null });
    while (vigente()) {
      let resultado: Validacion | "sin_conexion";
      try {
        resultado = await fuente.validar(intento.current, pago);
      } catch {
        resultado = "sin_conexion";
      }
      if (!vigente()) return;
      const seguir = (resultado === "sin_conexion" || puedeCambiar(resultado)) && Date.now() < fin;
      setEstado({ pago, buscando: seguir, resultado });
      if (!seguir) {
        if (resultado !== "sin_conexion" && resultado.estado === "confirmado") {
          anunciarConfirmado(resultado.montoCentimos);
          alConfirmar(intento.current);
        }
        return;
      }
      await new Promise((listo) => setTimeout(listo, CADA));
    }
  }, [fuente, alConfirmar]);

  const validar = useCallback((pago: PagoBuscado) => {
    intento.current = crypto.randomUUID();
    void buscar(pago);
  }, [buscar]);
  const limpiar = useCallback(() => {
    turno.current++;
    setEstado(null);
  }, []);
  useEffect(() => () => void turno.current++, []);

  // Buscar otra vez conserva el intento: si ya se confirmó y se perdió la respuesta, la recupera.
  return { estado, validar, repetir: buscar, limpiar };
}
