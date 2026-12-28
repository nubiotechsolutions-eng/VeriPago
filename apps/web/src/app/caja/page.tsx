import { clavePublicaPush } from "@/composicion/avisos-push";
import { CajaConectada } from "@/composicion/caja-navegador";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";

export const metadata = { title: `Vendedor · ${NOMBRE_PRODUCTO}` };

export default function PaginaCaja() {
  return <CajaConectada clavePush={clavePublicaPush} />;
}
