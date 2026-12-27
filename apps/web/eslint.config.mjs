import next from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

const capa = (type) => ({ type, pattern: `src/modulos/*/${type}`, capture: ["modulo"] });
const mismoModulo = (types) => ({
  to: { element: { types, captured: { modulo: "{{ from.element.captured.modulo }}" } } },
});
const CAPAS = ["dominio", "aplicacion", "infraestructura", "presentacion"];

const config = [
  { ignores: [".next/**", "public/lector/**", "next-env.d.ts", "playwright-report/**", "test-results/**", "pruebas/arquitectura/ejemplos/**"] },
  ...next,
  ...nextTypescript,
  {
    files: ["**/src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      "import/resolver": { typescript: { alwaysTryTypes: true } },
      "boundaries/elements": [
        ...CAPAS.map(capa),
        { type: "modulo", pattern: "src/modulos/*", capture: ["modulo"] },
        { type: "compartido", pattern: "src/compartido" },
        { type: "composicion", pattern: "src/composicion" },
        { type: "app", pattern: "src/app" },
      ],
    },
    rules: {
      "boundaries/no-unknown-files": "error",
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          checkAllOrigins: true,
          policies: [
            { allow: { to: { module: { origin: ["external", "core"] } } } },
            { allow: { dependency: { relationship: { to: "internal" } } } },
            {
              from: { element: { types: [...CAPAS, "composicion", "app"] } },
              allow: { to: { element: { type: "compartido" } } },
            },
            {
              from: { element: { types: ["aplicacion", "infraestructura", "presentacion", "composicion", "app"] } },
              allow: { to: { element: { type: "modulo", fileInternalPath: "index.ts" } } },
            },
            { from: { element: { type: "aplicacion" } }, allow: mismoModulo(["dominio"]) },
            {
              from: { element: { types: ["infraestructura", "presentacion"] } },
              allow: mismoModulo(["dominio", "aplicacion"]),
            },
            { from: { element: { type: "modulo" } }, allow: mismoModulo(CAPAS) },
            {
              from: { element: { type: "composicion" } },
              allow: { to: { element: { types: ["aplicacion", "infraestructura"] } } },
            },
            { from: { element: { type: "app" } }, allow: { to: { element: { type: "composicion" } } } },
            {
              from: { element: { type: "dominio" } },
              disallow: { to: { module: { origin: ["external", "core"] } } },
              message: "El dominio no usa librerías externas.",
            },
            {
              from: { element: { type: "aplicacion" } },
              disallow: {
                to: { module: { origin: "external", source: ["next", "react", "react-dom", "@supabase/*"] } },
              },
              message: "La aplicación no conoce Next.js, React ni Supabase: usa un puerto.",
            },
          ],
        },
      ],
    },
  },
  {
    // Entrada de Next.js: su ubicación es obligatoria y no pertenece a una capa.
    files: ["src/proxy.ts"],
    rules: { "boundaries/no-unknown-files": "off", "boundaries/dependencies": "off" },
  },
  {
    // Las pruebas viven junto al código y sí necesitan Vitest.
    files: ["**/src/**/*.test.{ts,tsx}"],
    rules: { "boundaries/dependencies": "off" },
  },
];

export default config;
