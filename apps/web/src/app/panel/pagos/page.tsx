import { abrirPagos } from "@/composicion/negocios";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { HistorialPagos } from "@/modulos/pagos";
import { MarcoPanel } from "../marco-panel";

export const metadata = { title: `Pagos · ${NOMBRE_PRODUCTO}` };

export default async function PaginaPagos({ searchParams }: PageProps<"/panel/pagos">) {
  const { correo, superadmin, ...datos } = await abrirPagos(await searchParams);
  return <MarcoPanel actual="/panel/pagos" correo={correo} superadmin={superadmin}><HistorialPagos {...datos} /></MarcoPanel>;
}
