import { abrirPagos } from "@/composicion/negocios";
import { confirmarPago } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { HistorialPagos } from "@/modulos/pagos";

export const metadata = { title: `Pagos · ${NOMBRE_PRODUCTO}` };

export default async function PaginaPagos({ searchParams }: PageProps<"/panel/pagos">) {
  const datos = await abrirPagos(await searchParams);
  return <HistorialPagos {...datos} confirmar={confirmarPago} />;
}
