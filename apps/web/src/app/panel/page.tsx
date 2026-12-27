import { ActualizarPanel } from "@/composicion/acceso-navegador";
import { abrirPanel } from "@/composicion/negocios";
import { crearCodigoCaja, crearSucursal, revocarCaja, revocarLector, verConexion, vincularLector } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Panel } from "@/modulos/negocios";
import { MarcoPanel } from "./marco-panel";

export const metadata = { title: `Panel · ${NOMBRE_PRODUCTO}` };

export default async function PaginaPanel() {
  const { negocios, superadmin, correo, ahora } = await abrirPanel();
  return (
    <MarcoPanel actual="/panel" correo={correo} superadmin={superadmin}>
      <Panel negocios={negocios} ahora={ahora} acciones={{ crearCodigoCaja, crearSucursal, vincularLector, verConexion, revocarLector, revocarCaja }} />
      <ActualizarPanel />
    </MarcoPanel>
  );
}
