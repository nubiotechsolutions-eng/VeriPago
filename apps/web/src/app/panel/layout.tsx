import { abrirAvisos } from "@/composicion/negocios";
import { PagosEnVivo } from "@/composicion/pagos-en-vivo";

export default async function MarcoAvisos({ children }: LayoutProps<"/panel">) {
  const avisos = await abrirAvisos();
  // Sin sesión, cada página redirige por su cuenta.
  return avisos ? <PagosEnVivo {...avisos}>{children}</PagosEnVivo> : children;
}
