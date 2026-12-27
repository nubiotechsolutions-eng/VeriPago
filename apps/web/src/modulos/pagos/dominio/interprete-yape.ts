import { solesACentimos } from "../../../compartido/dinero/dinero";
import type { Aviso, InterpreteAviso, ResultadoInterpretacion } from "./aviso";

const TITULO_PAGO = "Confirmación de Pago";

/**
 * Confirmado con un pago real de monto entero. Los céntimos ("1.50") y miles
 * ("1,250") son un supuesto, pero solo admiten una lectura: lo demás no se adivina.
 */
const PAGO_RECIBIDO =
  /^(\S.{0,119}) te envió un pago por S\/ (\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{1,7}(?:\.\d{1,2})?)\. El cód\. de seguridad es: (\d{3})$/;

const normalizar = (texto: string) => texto.normalize("NFC").replace(/\s+/g, " ").trim();

export const interpreteYape: InterpreteAviso = {
  origen: "yape",

  interpretar(aviso: Aviso): ResultadoInterpretacion {
    const titulo = normalizar(aviso.titulo);
    const texto = normalizar(aviso.texto);

    const partes = titulo === TITULO_PAGO ? PAGO_RECIBIDO.exec(texto) : null;
    const montoCentimos = partes && solesACentimos(partes[2]!.replaceAll(",", ""));
    if (partes && montoCentimos) {
      return {
        tipo: "pago",
        pagador: partes[1]!,
        montoCentimos,
        codigo: partes[3]!,
      };
    }

    // Ante la duda se avisa: es peor perder un pago que revisar una promoción.
    const pareceDinero = titulo === TITULO_PAGO || /S\//i.test(`${titulo} ${texto}`);
    return { tipo: pareceDinero ? "no_reconocido" : "ignorado" };
  },
};
