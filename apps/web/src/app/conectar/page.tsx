import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { ConectarLector } from "@/modulos/dispositivos";

export const metadata = { title: `Vincular celular · ${NOMBRE_PRODUCTO}`, robots: { index: false } };

export default function PaginaConectar() {
  return <ConectarLector />;
}
