import type { Worker } from "tesseract.js";
import type { LectorFoto } from "../aplicacion/puertos";
import { buscarSeguridad, leerCodigo, leerCodigoSuelto, leerMonto, leerMontoComprobante, type DatosComprobante, type DatosFoto, type Palabra } from "../dominio/comprobante";
import { leerReceptor } from "../dominio/receptor";
import { altoDerecho, buscarTarjeta, enderezar } from "../dominio/tarjeta";
import { separarTrazos, trazosDelCodigo, trazosDelMonto, type Trazo } from "../dominio/trazos";

const CARPETA = "/lector/7";
const LADO_MAXIMO = 1800;
const LADO_BUSQUEDA = 480;
const LADO_RECORTE = 3200;
const ANCHO_TARJETA = 900;
const MARGEN = 40;
/** Para guardar: se lee bien y pesa alrededor de 200 KB. */
const LADO_GUARDADO = 1400;
/** El cliente está esperando: pasado este tiempo se entrega lo que ya se leyó y el resto se escribe. */
const ESPERA = 9_000;
/** Pasado este tiempo no se empieza otra vista. */
const BASTA = 5_000;
/** El monto, el nombre y el código están arriba; los datos de la operación, abajo, solo demoran. */
const PARTE_UTIL = 0.72;
const TEXTO_DISPERSO = "11";
const UNA_LINEA = "7";
/** Cada cifra se lee a dos tamaños: si no coinciden, no se usa. */
const ALTURAS = [120, 84];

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

function escalar(foto: ImageBitmap, lado: number): HTMLCanvasElement {
  const escala = Math.min(1, lado / Math.max(foto.width, foto.height));
  const { tela, dibujo } = lienzo(foto.width * escala, foto.height * escala);
  dibujo.drawImage(foto, 0, 0, tela.width, tela.height);
  return tela;
}

/** Solo la tarjeta de Yape, derecha y grande: en una foto ocupa apenas una parte. */
function recortarTarjeta(foto: ImageBitmap): HTMLCanvasElement | null {
  const chica = escalar(foto, LADO_BUSQUEDA);
  const datos = (t: HTMLCanvasElement) => t.getContext("2d")!.getImageData(0, 0, t.width, t.height).data;
  const halladas = buscarTarjeta(datos(chica), chica.width, chica.height);
  if (!halladas) return null;
  // Se achica antes de enderezar para que las rayas de la pantalla se promedien.
  const anchoTarjeta = Math.hypot(halladas[1].x - halladas[0].x, halladas[1].y - halladas[0].y) / chica.width;
  const lado = (ANCHO_TARJETA * 1.3 / anchoTarjeta) * (Math.max(foto.width, foto.height) / foto.width);
  const grande = escalar(foto, Math.min(LADO_RECORTE, lado));
  const escala = grande.width / chica.width;
  const esquinas = halladas.map((p) => ({ x: p.x * escala, y: p.y * escala })) as typeof halladas;
  const alto = altoDerecho(esquinas, ANCHO_TARJETA);
  const { tela, dibujo } = lienzo(ANCHO_TARJETA + MARGEN * 2, alto + MARGEN * 2);
  dibujo.putImageData(new ImageData(enderezar(datos(grande), grande.width, grande.height, esquinas, ANCHO_TARJETA, alto), ANCHO_TARJETA, alto), MARGEN, MARGEN);
  return tela;
}

function parteDeArriba(tarjeta: HTMLCanvasElement): HTMLCanvasElement {
  const { tela, dibujo } = lienzo(tarjeta.width, tarjeta.height * PARTE_UTIL);
  dibujo.drawImage(tarjeta, 0, 0);
  return tela;
}

/** Gris y con luz pareja: compara cada punto con la luz de su alrededor. */
function normalizar(foto: HTMLCanvasElement): HTMLCanvasElement {
  const { tela, dibujo } = lienzo(foto.width, foto.height);
  dibujo.drawImage(foto, 0, 0);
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
  const { tela, dibujo } = lienzo(origen.width, origen.height);
  dibujo.translate(tela.width / 2, tela.height / 2);
  dibujo.rotate((grados * Math.PI) / 180);
  dibujo.drawImage(origen, -tela.width / 2, -tela.height / 2);
  return tela;
}

const sinTildes = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "");

type Lectura = { receptor: string | null; texto: DatosComprobante; cerca: DatosComprobante[] };

async function leerVista(trabajador: Worker, vista: HTMLCanvasElement): Promise<Lectura> {
  await trabajador.setParameters({ tessedit_pageseg_mode: TEXTO_DISPERSO as never, tessedit_char_whitelist: "" });
  const { data } = await trabajador.recognize(vista, { rotateAuto: true }, { text: true, blocks: true, imageGrey: true });
  const palabras: Palabra[] = (data.blocks ?? []).flatMap((b) =>
    b.paragraphs.flatMap((x) => x.lines.flatMap((l) => l.words.map((w) => ({ texto: sinTildes(w.text), ...w.bbox })))),
  );
  const texto = { montoCentimos: leerMontoComprobante(data.text), codigo: leerCodigo(palabras) };
  const receptor = leerReceptor(data.text);
  if (!data.imageGrey) return { receptor, texto, cerca: [] };

  const recta = new Image();
  recta.src = data.imageGrey;
  await recta.decode();
  // De cerca: solo las cifras, sin "S/", sin el ícono y sin los cuadros, que confunden al lector.
  const deCerca = async (zona: Zona, elegir: (trazos: Trazo[], ancho: number) => Trazo[], letras: string, altura: number) => {
    const escala = altura / zona.alto;
    const { tela, dibujo } = lienzo(Math.min(zona.ancho, recta.width - zona.x) * escala, altura);
    dibujo.drawImage(recta, -zona.x * escala, -zona.y * escala, recta.width * escala, recta.height * escala);
    const p = dibujo.getImageData(0, 0, tela.width, tela.height).data;
    const cifras = elegir(separarTrazos(Uint8Array.from({ length: p.length / 4 }, (_, i) => p[i * 4]!), tela.width), tela.width);
    if (cifras.length === 0) return "";
    const separacion = 8;
    const limpia = lienzo(cifras.reduce((s, t) => s + t.x1 - t.x0 + 1 + separacion, 60), altura + 60);
    let x = 30;
    for (const t of cifras) {
      const [ancho, alto] = [t.x1 - t.x0 + 5, t.y1 - t.y0 + 5];
      limpia.dibujo.drawImage(tela, t.x0 - 2, t.y0 - 2, ancho, alto, x, t.y0 + 28, ancho, alto);
      x += ancho - 4 + separacion;
    }
    await trabajador.setParameters({ tessedit_pageseg_mode: UNA_LINEA as never, tessedit_char_whitelist: letras });
    return (await trabajador.recognize(limpia.tela)).data.text.trim();
  };

  const seguridad = buscarSeguridad(palabras);
  // El ícono pegado a "SEGURIDAD" agranda su recuadro: el ancho de la palabra dice el alto real de la letra.
  const letra = seguridad ? Math.min(seguridad.y1 - seguridad.y0, (seguridad.x1 - seguridad.x0) / 6) : 0;
  const signo = palabras.find((p) => /^s[/il|1]/i.test(p.texto) && p.y1 - p.y0 > letra * 1.3);
  const cerca: DatosComprobante[] = [];
  for (const altura of ALTURAS) {
    const leido: DatosComprobante = { montoCentimos: null, codigo: null };
    if (seguridad) {
      const alto = letra;
      const zona = { x: seguridad.x1 + alto * 4.5, y: (seguridad.y0 + seguridad.y1) / 2 - alto * 1.4, ancho: alto * 26, alto: alto * 2.8 };
      leido.codigo = leerCodigoSuelto(await deCerca(zona, trazosDelCodigo, "0123456789", altura));
    }
    if (signo) {
      const alto = signo.y1 - signo.y0;
      // Las cifras pueden ser más altas que el "S/": si tocan el borde, se descartan.
      const zona = { x: Math.max(0, signo.x0 - alto * 0.1), y: signo.y0 - alto * 0.7, ancho: alto * 11, alto: alto * 2.2 };
      leido.montoCentimos = leerMonto(await deCerca(zona, trazosDelMonto, "0123456789.,", altura));
    }
    cerca.push(leido);
  }
  return { receptor, texto, cerca };
}

/** Se acepta un dato con dos lecturas iguales, y al menos una de cerca. */
function acordar<C extends keyof DatosComprobante>(lecturas: Lectura[], campo: C): DatosComprobante[C] | null {
  const cerca = lecturas.flatMap((l) => l.cerca.map((c) => c[campo])).filter((v) => v !== null);
  const votos = [...cerca, ...lecturas.map((l) => l.texto[campo])];
  const cuantos = (v: DatosComprobante[C]) => votos.filter((x) => x === v).length;
  const [mejor, segundo] = [...new Set(cerca)].sort((a, b) => cuantos(b) - cuantos(a));
  if (mejor === undefined || cuantos(mejor) < 2) return null;
  if (segundo !== undefined && cuantos(segundo) === cuantos(mejor)) return null;
  // Si el texto completo nunca coincide y ve otra cantidad de cifras, sobra o falta una.
  const textos = lecturas.map((l) => l.texto[campo]).filter((v) => v !== null);
  const dudoso = !textos.includes(mejor) && textos.some((t) => String(t).length !== String(mejor).length);
  return dudoso ? null : mejor;
}

export const lectorFoto: LectorFoto = {
  preparar: () => void preparar().catch(soltar),

  async achicar(archivo) {
    const foto = await createImageBitmap(archivo);
    const tela = escalar(foto, LADO_GUARDADO);
    foto.close();
    return new Promise((listo, fallar) => tela.toBlob((b) => (b ? listo(b) : fallar(new Error("No se pudo preparar la foto"))), "image/jpeg", 0.75));
  },

  async leer(archivo) {
    const inicio = Date.now();
    const total: DatosFoto = { montoCentimos: null, codigo: null, receptor: null };
    let ocupado = false;
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const limite = new Promise<DatosFoto>((listo) => {
      reloj = setTimeout(() => {
        // Si sigue ocupado con esta foto, la próxima usa uno nuevo. Si aún se descarga, se lo deja terminar.
        if (ocupado) soltar();
        listo({ ...total });
      }, ESPERA);
    });
    const trabajo = async () => {
      const [trabajador, foto] = await Promise.all([preparar(), createImageBitmap(archivo)]);
      if (Date.now() - inicio >= ESPERA) return total;
      ocupado = true;
      const tarjeta = recortarTarjeta(foto);
      const cruda = escalar(foto, LADO_MAXIMO);
      foto.close();
      const lecturas: Lectura[] = [];
      // Primero la tarjeta sola. Si no se encontró, la foto entera, que de costado no siempre se endereza sola.
      const vistas = tarjeta
        ? [() => normalizar(parteDeArriba(tarjeta)), () => parteDeArriba(tarjeta), () => normalizar(tarjeta), () => cruda]
        : [() => cruda, () => normalizar(cruda), () => girar(normalizar(cruda), 6), () => girar(normalizar(cruda), -6)];
      for (const vista of vistas) {
        lecturas.push(await leerVista(trabajador, vista()));
        total.receptor ??= lecturas.at(-1)!.receptor;
        total.codigo = acordar(lecturas, "codigo");
        total.montoCentimos = acordar(lecturas, "montoCentimos");
        if ((total.codigo && total.montoCentimos) || Date.now() - inicio > BASTA) break;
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
