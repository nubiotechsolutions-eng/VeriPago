import { redirect } from "next/navigation";
import { Ingreso } from "@/composicion/acceso-navegador";
import { leerSesion } from "@/composicion/sesion";
import { MANIFIESTO_PANEL } from "@/compartido/config/manifiesto";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Portada } from "@/compartido/ui/portada";

export const metadata = { title: `Ingresar · ${NOMBRE_PRODUCTO}`, manifest: MANIFIESTO_PANEL };

export default async function PaginaIngresar() {
  if ((await leerSesion()).usuarioId) redirect("/panel");
  return <Portada actual="/ingresar" titulo="Ingresa a tu negocio" texto="Mira tus pagos en vivo y quién los atendió."><Ingreso /></Portada>;
}
