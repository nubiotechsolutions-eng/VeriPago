import { cookies } from "next/headers";
import { abrirPanel } from "@/composicion/negocios";
import { crearSucursal, revocarLector, verConexion, vincularLector } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Configuracion, COOKIE_LOCAL } from "@/modulos/negocios";
import { MarcoPanel } from "../marco-panel";

export const metadata = { title: `Configuración · ${NOMBRE_PRODUCTO}` };

export default async function PaginaConfiguracion() {
  const { negocios, acceso, ahora } = await abrirPanel();
  const local = (await cookies()).get(COOKIE_LOCAL)?.value;
  return (
    <MarcoPanel actual="/panel/configuracion" acceso={acceso}>
      <Configuracion negocios={negocios} local={local} ahora={ahora} acciones={{ crearSucursal, vincularLector, verConexion, revocarLector }} />
    </MarcoPanel>
  );
}
