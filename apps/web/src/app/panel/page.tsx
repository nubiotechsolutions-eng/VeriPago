import { cookies } from "next/headers";
import { AvisosPanel } from "@/composicion/avisos-navegador";
import { clavePublicaPush } from "@/composicion/avisos-push";
import { abrirPanel } from "@/composicion/negocios";
import { EstadoEnVivo } from "@/composicion/pagos-en-vivo";
import { confirmarPago } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { COOKIE_LOCAL, Panel } from "@/modulos/negocios";
import { MarcoPanel } from "./marco-panel";

export const metadata = { title: `Panel · ${NOMBRE_PRODUCTO}` };

export default async function PaginaPanel() {
  const { negocios, acceso, ahora } = await abrirPanel();
  return (
    <MarcoPanel actual="/panel" acceso={acceso}>
      <AvisosPanel clave={clavePublicaPush} />
      <EstadoEnVivo />
      <Panel negocios={negocios} local={(await cookies()).get(COOKIE_LOCAL)?.value} ahora={ahora} confirmar={confirmarPago} />
    </MarcoPanel>
  );
}
