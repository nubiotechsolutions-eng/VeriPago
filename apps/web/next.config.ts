import type { NextConfig } from "next";
import { validarEntorno } from "./src/composicion/entorno";

// Se ejecuta al iniciar y al compilar: si falta una variable, no arranca.
validarEntorno(process.env);

const encabezados = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Los navegadores la ignoran en http, así que no afecta al desarrollo local.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const config: NextConfig = {
  poweredByHeader: false,
  headers: async () => [
    { source: "/:path*", headers: encabezados },
    // Cambian poco: se guardan un día en el equipo en vez de pedirlas en cada visita.
    { source: "/:archivo(.+\\.(?:webp|png))", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    // La carpeta lleva la versión: nunca cambia.
    { source: "/lector/:archivo*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
  ],
};

export default config;
