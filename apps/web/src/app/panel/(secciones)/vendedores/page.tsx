import { abrirVendedores } from "@/composicion/negocios";
import { anularCodigo, cambiarCodigo, crearCodigoCaja, revocarCaja } from "@/composicion/panel";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Vendedores } from "@/modulos/negocios";

export const metadata = { title: `Vendedores · ${NOMBRE_PRODUCTO}` };

export default async function PaginaVendedores() {
  const negocios = await abrirVendedores();
  return (
    <Vendedores negocios={negocios} acciones={{ crear: crearCodigoCaja, quitar: revocarCaja, anular: anularCodigo, cambiar: cambiarCodigo }} />
  );
}
