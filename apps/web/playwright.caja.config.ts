import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import QRCode from "qrcode";

// Usa la base local real. Requiere "pnpm db:start" y "pnpm entorno".
process.loadEnvFile(".env.local");
// Crean y borran negocios falsos: nunca contra la base de internet.
if (!["127.0.0.1", "localhost"].includes(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname)) {
  throw new Error("Estas pruebas solo corren contra la base local. Tu .env.local apunta a internet.");
}
const PUERTO = 3200;
const url = `http://localhost:${PUERTO}`;

/** Video de un QR con un código bien formado que no existe, para la cámara simulada. */
function crearVideoQr(): string {
  const archivo = path.join(import.meta.dirname, ".next", "camara-prueba.y4m");
  // En una copia recién descargada la carpeta aún no existe.
  mkdirSync(path.dirname(archivo), { recursive: true });
  const { modules } = QRCode.create(`${url}/caja#codigo=ABCDEFGHJK`);
  const [ancho, alto, celda] = [640, 480, 10];
  const luz = Buffer.alloc(ancho * alto, 235);
  const [x0, y0] = [(ancho - modules.size * celda) >> 1, (alto - modules.size * celda) >> 1];
  for (let y = 0; y < modules.size * celda; y++) {
    for (let x = 0; x < modules.size * celda; x++) {
      if (modules.get(Math.floor(y / celda), Math.floor(x / celda))) luz[(y0 + y) * ancho + x0 + x] = 16;
    }
  }
  const cuadro = Buffer.concat([Buffer.from("FRAME\n"), luz, Buffer.alloc((ancho * alto) / 2, 128)]);
  writeFileSync(archivo, Buffer.concat([Buffer.from(`YUV4MPEG2 W${ancho} H${alto} F10:1 Ip A1:1 C420jpeg\n`), cuadro, cuadro]));
  return archivo;
}

const chrome = { channel: "chrome", permissions: ["camera"], launchOptions: {
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-video-capture=${crearVideoQr()}`],
} };

export default defineConfig({
  testDir: "./e2e-caja",
  forbidOnly: Boolean(process.env.CI),
  // En GitHub, cada falla se anota con su detalle.
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: { baseURL: url, trace: "retain-on-failure" },
  projects: [
    { name: "android", use: { ...devices["Pixel 7"], ...chrome } },
    { name: "pc", use: { ...devices["Desktop Chrome"], ...chrome } },
    { name: "iphone", use: { ...devices["iPhone 15"] }, grepInvert: /cámara/ },
  ],
  webServer: {
    command: `pnpm build && pnpm start --port ${PUERTO}`,
    url,
    timeout: 180_000,
    reuseExistingServer: false,
    env: { NEXT_PUBLIC_APP_URL: url },
  },
});
