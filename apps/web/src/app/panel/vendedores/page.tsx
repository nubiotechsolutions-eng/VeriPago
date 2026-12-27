import { abrirPanel } from "@/composicion/negocios";
import { anularCodigo, cambiarCodigo, crearCodigoCaja, revocarCaja } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Vendedores } from "@/modulos/negocios";
import { MarcoPanel } from "../marco-panel";

export const metadata = { title: `Vendedores · ${NOMBRE_PRODUCTO}` };

export default async function PaginaVendedores() {
  const { negocios, acceso } = await abrirPanel();
  return (
    <MarcoPanel actual="/panel/vendedores" acceso={acceso}>
      <Vendedores negocios={negocios} acciones={{ crear: crearCodigoCaja, quitar: revocarCaja, anular: anularCodigo, cambiar: cambiarCodigo }} />
    </MarcoPanel>
  );
}
