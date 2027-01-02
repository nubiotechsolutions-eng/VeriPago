import { notFound } from "next/navigation";
import { abrirSucursales } from "@/composicion/negocios";
import { guardarNombreYape, revocarLector, verConexion, vincularLector } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { DetalleSucursal } from "@/modulos/negocios";

export const metadata = { title: `Sucursal · ${NOMBRE_PRODUCTO}` };

export default async function PaginaSucursal({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { negocios, ahora }] = await Promise.all([params, abrirSucursales()]);
  const negocio = negocios.find((n) => n.sucursales.some((s) => s.id === id));
  const sucursal = negocio?.sucursales.find((s) => s.id === id);
  if (!negocio || !sucursal) notFound();
  return (
    <DetalleSucursal negocio={negocio.nombre} sucursal={sucursal} ahora={ahora} acciones={{ guardarNombreYape, vincularLector, verConexion, revocarLector }} />
  );
}
