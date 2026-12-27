import type { Worker } from "tesseract.js";
import type { LectorFoto } from "../aplicacion/puertos";
import { leerCodigoSuelto, leerComprobante, leerMonto, type DatosComprobante } from "../dominio/comprobante";

const CARPETA = "/lector/7";
const LADO_MAXIMO = 1800;
/** Una foto tomada de costado no siempre se endereza sola. */
const GIROS = [0, 6, -6];
const ESPERA = 45_000;
const TEXTO_DISPERSO = "11";
const UNA_LINEA = "7";

type Zona = { x: number; y: number; ancho: number; alto: number };

let lector: Promise<Worker> | null = null;

/** Se descarga la primera vez que hace falta y queda guardado en el equipo. */
const preparar = () =>
  (lector ??= import("tesseract.js").then(({ createWorker }) =>
    createWorker("spa", 1, { workerPath: `${CARPETA}/worker.min.js`, corePath: CARPETA, langPath: CARPETA, workerBlobURL: false }),
  ));

const soltar = () => {
  const anterior = lector;
  lector = null;
  void anterior?.then((w) => w.terminate()).catch(() => {});
};

function lienzo(ancho: number, alto: number) {
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(ancho));
  tela.height = Math.max(1, Math.round(alto));
  const dibujo = tela.getContext("2d", { willReadFrequently: true })!;
  dibujo.fillStyle = "#fff";
  dibujo.fillRect(0, 0, tela.width, tela.height);
  dibujo.imageSmoothingQuality = "high";
  return { tela, dibujo };
}

/** Gris y con luz pareja: compara cada punto con la luz de su alrededor. */
function normalizar(foto: ImageBitmap): HTMLCanvasElement {
  const escala = Math.min(1, LADO_MAXIMO / Math.max(foto.width, foto.height));
  const { tela, dibujo } = lienzo(foto.width * escala, foto.height * escala);
  dibujo.drawImage(foto, 0, 0, tela.width, tela.height);
  const mini = lienzo(tela.width / 40, tela.height / 40);
  mini.dibujo.drawImage(tela, 0, 0, mini.tela.width, mini.tela.height);
  const fondo = lienzo(tela.width, tela.height);
  fondo.dibujo.drawImage(mini.tela, 0, 0, tela.width, tela.height);

  const imagen = dibujo.getImageData(0, 0, tela.width, tela.height);
  const luz = fondo.dibujo.getImageData(0, 0, tela.width, tela.height).data;
  const p = imagen.data;
  const gris = (d: Uint8ClampedArray, i: number) => d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11;
  for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = Math.min(255, (gris(p, i) / Math.max(24, gris(luz, i))) * 215);
  dibujo.putImageData(imagen, 0, 0);
  return tela;
}

function girar(origen: HTMLCanvasElement, grados: number) {
  if (grados === 0) return origen;
  const { tela, dibujo } = lienzo(origen.width, origen.height);
  dibujo.translate(tela.width / 2, tela.height / 2);
  dibujo.rotate((grados * Math.PI) / 180);
  dibujo.drawImage(origen, -tela.width / 2, -tela.height / 2);
  return tela;
}

const sinTildes = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "");

async function leerVista(trabajador: Worker, vista: HTMLCanvasElement): Promise<DatosComprobante> {
  await trabajador.setParameters({ tessedit_pageseg_mode: TEXTO_DISPERSO as never, tessedit_char_whitelist: "" });
  const { data } = await trabajador.recognize(vista, { rotateAuto: true }, { text: true, blocks: true, imageGrey: true });
  const leido = leerComprobante(data.text);
  if ((leido.codigo && leido.montoCentimos) || !data.imageGrey) return leido;

  // Segunda lectura, de cerca: a la derecha de "seguridad" y de "S/".
  const palabras = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((x) => x.lines.flatMap((l) => l.words)));
  const recta = new Image();
  recta.src = data.imageGrey;
  await recta.decode();
  const deCerca = async (ancla: RegExp, letras: string) => {
    const palabra = palabras.find((w) => ancla.test(sinTildes(w.text)));
    if (!palabra) return "";
    const alto = palabra.bbox.y1 - palabra.bbox.y0;
    const zona: Zona = { x: palabra.bbox.x1 + alto * 0.3, y: (palabra.bbox.y0 + palabra.bbox.y1) / 2 - alto * 1.4, ancho: alto * 22, alto: alto * 2.8 };
    zona.ancho = Math.min(zona.ancho, recta.width - zona.x);
    if (zona.ancho < alto) return "";
    const escala = 110 / zona.alto;
    const { tela, dibujo } = lienzo(zona.ancho * escala + 40, 150);
    dibujo.drawImage(recta, zona.x, zona.y, zona.ancho, zona.alto, 20, 20, zona.ancho * escala, 110);
    await trabajador.setParameters({ tessedit_pageseg_mode: UNA_LINEA as never, tessedit_char_whitelist: letras });
    return (await trabajador.recognize(tela)).data.text.trim();
  };
  return {
    codigo: leido.codigo ?? leerCodigoSuelto(await deCerca(/segurid/i, "0123456789 ")),
    montoCentimos: leido.montoCentimos ?? leerMonto(await deCerca(/^s\/\.?$/i, "0123456789.,")),
  };
}

export const lectorFoto: LectorFoto = {
  preparar: () => void preparar().catch(soltar),

  async leer(archivo) {
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const limite = new Promise<never>((_, fallar) => {
      reloj = setTimeout(() => fallar(new Error("La lectura tardó demasiado")), ESPERA);
    });
    const trabajo = async () => {
      const [trabajador, foto] = await Promise.all([preparar(), createImageBitmap(archivo)]);
      const base = normalizar(foto);
      foto.close();
      const total: DatosComprobante = { montoCentimos: null, codigo: null };
      for (const grados of GIROS) {
        const parcial = await leerVista(trabajador, girar(base, grados));
        total.codigo ??= parcial.codigo;
        total.montoCentimos ??= parcial.montoCentimos;
        if (total.codigo && total.montoCentimos) break;
      }
      return total;
    };
    try {
      return await Promise.race([trabajo(), limite]);
    } catch (error) {
      soltar();
      throw error;
    } finally {
      clearTimeout(reloj);
    }
  },
};
