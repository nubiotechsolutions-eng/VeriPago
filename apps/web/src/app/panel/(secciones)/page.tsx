import { cookies } from "next/headers";
import { AvisosPanel } from "@/composicion/avisos-navegador";
import { clavePublicaPush } from "@/composicion/avisos-push";
import { abrirPanel } from "@/composicion/negocios";
import { EstadoEnVivo } from "@/composicion/pagos-en-vivo";
import { confirmarPago } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { COOKIE_LOCAL, Panel } from "@/modulos/negocios";

export const metadata = { title: `Panel · ${NOMBRE_PRODUCTO}` };

export default async function PaginaPanel() {
  const { negocios, ahora } = await abrirPanel();
  return (
    <>
      <AvisosPanel clave={clavePublicaPush} />
      <Panel enVivo={<EstadoEnVivo />} negocios={negocios} local={(await cookies()).get(COOKIE_LOCAL)?.value} ahora={ahora} confirmar={confirmarPago} />
    </>
  );
}
