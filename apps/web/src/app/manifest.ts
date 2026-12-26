import type { MetadataRoute } from "next";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `Caja ${NOMBRE_PRODUCTO}`,
    short_name: NOMBRE_PRODUCTO,
    description: "Avisos de pago para el vendedor",
    lang: "es-PE",
    start_url: "/caja",
    display: "standalone",
    background_color: "#f5f5f4",
    theme_color: "#14532d",
    icons: [192, 512].map((n) => ({ src: `/icono-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })),
  };
}
