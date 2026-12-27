import { abrirPanel } from "@/composicion/negocios";
import { PanelEnVivo } from "@/composicion/panel-en-vivo";
import { crearCodigoCaja, crearSucursal, revocarCaja, revocarLector, verConexion, vincularLector } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Panel } from "@/modulos/negocios";
import { MarcoPanel } from "./marco-panel";

export const metadata = { title: `Panel · ${NOMBRE_PRODUCTO}` };

export default async function PaginaPanel() {
  const { negocios, acceso, ahora } = await abrirPanel();
  return (
    <MarcoPanel actual="/panel" acceso={acceso}>
      <PanelEnVivo sucursales={negocios.flatMap((n) => n.sucursales.map((s) => s.id))} />
      <Panel negocios={negocios} ahora={ahora} acciones={{ crearCodigoCaja, crearSucursal, vincularLector, verConexion, revocarLector, revocarCaja }} />
    </MarcoPanel>
  );
}
