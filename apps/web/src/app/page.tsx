import { redirect } from "next/navigation";

/** No hay portada aparte: el ingreso ya ofrece los dos caminos. */
export default function Inicio() {
  redirect("/ingresar");
}
