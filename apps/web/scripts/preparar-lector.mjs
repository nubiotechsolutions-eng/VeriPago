// Copia el lector de texto a "public": se sirve desde nuestro dominio y la foto no sale del celular.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const web = path.join(import.meta.dirname, "..");
const propio = createRequire(path.join(web, "package.json"));
const raiz = (nombre, desde = propio) => path.dirname(desde.resolve(`${nombre}/package.json`));
const lector = raiz("tesseract.js");
const nucleo = raiz("tesseract.js-core", createRequire(path.join(lector, "package.json")));
const destino = path.join(web, "public", "lector", "7");

rmSync(path.dirname(destino), { recursive: true, force: true });
mkdirSync(destino, { recursive: true });
cpSync(path.join(lector, "dist", "worker.min.js"), path.join(destino, "worker.min.js"));
cpSync(path.join(raiz("@tesseract.js-data/spa"), "4.0.0_best_int", "spa.traineddata.gz"), path.join(destino, "spa.traineddata.gz"));
// El navegador descarga solo la variante que soporta.
for (const variante of ["lstm", "simd-lstm", "relaxedsimd-lstm"]) {
  cpSync(path.join(nucleo, `tesseract-core-${variante}.wasm.js`), path.join(destino, `tesseract-core-${variante}.wasm.js`));
}
