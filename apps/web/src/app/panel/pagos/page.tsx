import { abrirPagos } from "@/composicion/negocios";
import { confirmarPago } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { HistorialPagos } from "@/modulos/pagos";
import { MarcoPanel } from "../marco-panel";

export const metadata = { title: `Pagos · ${NOMBRE_PRODUCTO}` };

export default async function PaginaPagos({ searchParams }: PageProps<"/panel/pagos">) {
  const { acceso, ...datos } = await abrirPagos(await searchParams);
  return <MarcoPanel actual="/panel/pagos" acceso={acceso}><HistorialPagos {...datos} confirmar={confirmarPago} /></MarcoPanel>;
}
