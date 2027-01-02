import { abrirMarco } from "@/composicion/negocios";
import { clavePublicaPush } from "@/composicion/avisos-push";
import { PagosEnVivo } from "@/composicion/pagos-en-vivo";
import { MANIFIESTO_PANEL } from "@/compartido/config/manifiesto";
import { MarcoPanel } from "./marco-panel";

export const metadata = { manifest: MANIFIESTO_PANEL };

/** No se vuelve a pedir al cambiar de sección: cada página trae solo lo suyo y comprueba la sesión. */
export default async function MarcoDelPanel({ children }: LayoutProps<"/panel">) {
  const { acceso, avisos } = await abrirMarco();
  return <PagosEnVivo {...avisos}><MarcoPanel acceso={acceso} clavePush={clavePublicaPush}>{children}</MarcoPanel></PagosEnVivo>;
}
