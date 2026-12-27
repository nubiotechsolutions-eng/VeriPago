import { abrirPanel } from "@/composicion/negocios";
import { crearSucursal } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Sucursales } from "@/modulos/negocios";
import { MarcoPanel } from "../marco-panel";

export const metadata = { title: `Sucursales · ${NOMBRE_PRODUCTO}` };

export default async function PaginaSucursales() {
  const { negocios, acceso, ahora } = await abrirPanel();
  return (
    <MarcoPanel actual="/panel/sucursales" acceso={acceso}>
      <Sucursales negocios={negocios} ahora={ahora} crear={crearSucursal} />
    </MarcoPanel>
  );
}
