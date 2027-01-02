import { abrirSucursales } from "@/composicion/negocios";
import { crearSucursal } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Sucursales } from "@/modulos/negocios";

export const metadata = { title: `Sucursales · ${NOMBRE_PRODUCTO}` };

export default async function PaginaSucursales() {
  const { negocios, ahora } = await abrirSucursales();
  return (
    <Sucursales negocios={negocios} ahora={ahora} crear={crearSucursal} />
  );
}
