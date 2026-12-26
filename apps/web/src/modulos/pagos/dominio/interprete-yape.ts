import type { Aviso, InterpreteAviso, ResultadoInterpretacion } from "./aviso";

const TITULO_PAGO = "Confirmación de Pago";

/**
 * Único formato confirmado con un pago real. Solo montos enteros de hasta tres
 * cifras: decimales y miles se agregan cuando haya un texto real que copiar.
 */
const PAGO_RECIBIDO =
  /^(\S.{0,119}) te envió un pago por S\/ ([1-9]\d{0,2})\. El cód\. de seguridad es: (\d{3})$/;

const normalizar = (texto: string) => texto.normalize("NFC").replace(/\s+/g, " ").trim();

export const interpreteYape: InterpreteAviso = {
  origen: "yape",

  interpretar(aviso: Aviso): ResultadoInterpretacion {
    const titulo = normalizar(aviso.titulo);
    const texto = normalizar(aviso.texto);

    const partes = titulo === TITULO_PAGO ? PAGO_RECIBIDO.exec(texto) : null;
    if (partes) {
      return {
        tipo: "pago",
        pagador: partes[1]!,
        montoCentimos: Number(partes[2]) * 100,
        codigo: partes[3]!,
      };
    }

    // Ante la duda se avisa: es peor perder un pago que revisar una promoción.
    const pareceDinero = titulo === TITULO_PAGO || /S\//i.test(`${titulo} ${texto}`);
    return { tipo: pareceDinero ? "no_reconocido" : "ignorado" };
  },
};
