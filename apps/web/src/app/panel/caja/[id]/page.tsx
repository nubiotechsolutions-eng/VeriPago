import { abrirCajaDelPanel } from "@/composicion/negocios";
import { cerrarTurnoSinConteo } from "@/composicion/panel";
import { CON_TURNOS, NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { VistaCaja } from "@/modulos/negocios";
import { ListaTurnos } from "@/modulos/turnos";
import { MarcoPanel } from "../../marco-panel";

export const metadata = { title: `Vendedor · ${NOMBRE_PRODUCTO}` };

export default async function PaginaCaja({ params }: PageProps<"/panel/caja/[id]">) {
  const { acceso, caja, turnos } = await abrirCajaDelPanel((await params).id);
  return (
    <MarcoPanel actual="/panel/vendedores" acceso={acceso}>
      <VistaCaja caja={caja}>
        {CON_TURNOS && <h2 className="mt-6 text-lg font-bold text-tinta">Turnos de los últimos 7 días</h2>}
        {CON_TURNOS && (turnos.length > 0
          ? <ListaTurnos turnos={turnos} variasSucursales={false} cerrar={cerrarTurnoSinConteo} />
          : <p className="mt-2 text-slate-600">No abrió turnos en los últimos 7 días. El efectivo solo se registra con un turno abierto.</p>)}
      </VistaCaja>
    </MarcoPanel>
  );
}
