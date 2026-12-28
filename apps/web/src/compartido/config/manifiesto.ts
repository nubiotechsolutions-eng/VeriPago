import type { MetadataRoute } from "next";
import { NOMBRE_PRODUCTO } from "./producto";

/** Dos apps instalables: la del vendedor y la del administrador, cada una abre lo suyo. */
export const manifiesto = (app: { name: string; description: string; start_url: string; scope: string }): MetadataRoute.Manifest => ({
  ...app,
  id: app.start_url,
  short_name: app.name,
  lang: "es-PE",
  display: "standalone",
  background_color: "#f6f9fe",
  theme_color: "#1a55d6",
  icons: [192, 512].map((n) => ({ src: `/icono-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })),
});

export const MANIFIESTO_PANEL = "/panel.webmanifest";
export const panelInstalable = () => manifiesto({ name: NOMBRE_PRODUCTO, description: "Los pagos de tu negocio", start_url: "/panel", scope: "/" });
export const vendedorInstalable = () => manifiesto({ name: `Vendedor ${NOMBRE_PRODUCTO}`, description: "Avisos de pago para el vendedor", start_url: "/caja", scope: "/caja" });
