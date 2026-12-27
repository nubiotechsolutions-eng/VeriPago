import { permanentRedirect } from "next/navigation";

// Dirección anterior: puede estar guardada en algún equipo.
export default function PaginaConfiguracion() {
  permanentRedirect("/panel/sucursales");
}
