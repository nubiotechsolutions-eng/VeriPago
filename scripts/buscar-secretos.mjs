// Falla si algún archivo que Git subiría contiene algo con forma de clave.
// Nunca imprime el valor encontrado: solo archivo, línea y tipo.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const PATRONES = {
  "clave secreta de Supabase": /sb_secret_[\w-]{10,}/,
  "clave pública de Supabase": /sb_publishable_[\w-]{10,}/,
  "token de acceso de Supabase": /sbp_[a-f0-9]{20,}/,
  "token JWT": /eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/,
  "llave privada": /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  "base de datos con contraseña": /postgres(?:ql)?:\/\/[^\s:@/]+:[^\s@]+@/,
  "token de GitHub": /(?:gh[pousr]_|github_pat_)\w{20,}/,
  "DSN de Sentry": /https:\/\/[a-f0-9]{32}@[\w.-]+/,
};

const archivos = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
  { encoding: "utf8" },
)
  .split("\0")
  .filter((ruta) => ruta && existsSync(ruta));

const hallazgos = [];
for (const ruta of archivos) {
  if (/(^|\/)\.env(\.|$)/.test(ruta) && !ruta.endsWith(".env.example")) {
    hallazgos.push(`${ruta}: archivo de entorno privado`);
  }
  readFileSync(ruta, "utf8")
    .split("\n")
    .forEach((linea, i) => {
      for (const [tipo, patron] of Object.entries(PATRONES)) {
        if (patron.test(linea)) hallazgos.push(`${ruta}:${i + 1}: ${tipo}`);
      }
    });
}

if (hallazgos.length > 0) {
  console.error("Posibles claves encontradas:\n" + hallazgos.join("\n"));
  process.exit(1);
}
console.log(`Sin claves en ${archivos.length} archivos.`);
