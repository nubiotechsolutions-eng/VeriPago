// Crea apps/web/.env.local con las claves de la base LOCAL. No las muestra
// en pantalla y no reemplaza un archivo que ya exista.
import { execSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";

const DESTINO = "apps/web/.env.local";
if (existsSync(DESTINO)) {
  console.log(`${DESTINO} ya existe. No se modificó.`);
  process.exit(0);
}

let salida;
try {
  salida = execSync("pnpm supabase status -o env", {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
} catch {
  console.error("La base local no está encendida. Ejecuta primero: pnpm db:start");
  process.exit(1);
}

const leer = (nombre) => {
  const valor = salida.match(new RegExp(`^${nombre}="?([^"\\r\\n]+)"?`, "m"))?.[1];
  if (!valor) {
    console.error(`Supabase no entregó ${nombre}.`);
    process.exit(1);
  }
  return valor;
};

writeFileSync(
  DESTINO,
  [
    `NEXT_PUBLIC_SUPABASE_URL=${leer("API_URL")}`,
    `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${leer("PUBLISHABLE_KEY")}`,
    `SUPABASE_SECRET_KEY=${leer("SECRET_KEY")}`,
    "NEXT_PUBLIC_APP_URL=http://localhost:3000",
    "SENTRY_DSN=",
    "",
  ].join("\n"),
);
console.log(`${DESTINO} creado con las claves locales.`);
