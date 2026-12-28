import { abrirAvisos } from "@/composicion/negocios";
import { PagosEnVivo } from "@/composicion/pagos-en-vivo";
import { MANIFIESTO_PANEL } from "@/compartido/config/manifiesto";

export const metadata = { manifest: MANIFIESTO_PANEL };

export default async function MarcoAvisos({ children }: LayoutProps<"/panel">) {
  const avisos = await abrirAvisos();
  // Sin sesión, cada página redirige por su cuenta.
  return avisos ? <PagosEnVivo {...avisos}>{children}</PagosEnVivo> : children;
}
