import Link from "next/link";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Entrada } from "@/compartido/ui/entrada";

export default function Inicio() {
  return (
    <Entrada titulo={NOMBRE_PRODUCTO} texto="El vendedor ve el aviso de pago en su pantalla, sin acceso a la cuenta del dueño.">
      <Link href="/ingresar" className="mt-6 block rounded-lg bg-marca p-4 text-center text-lg font-semibold text-white hover:bg-marca-fuerte">
        Ingresar
      </Link>
      <Link href="/caja" className="mt-3 block rounded-lg border-2 border-marca p-4 text-center text-lg font-semibold text-marca hover:bg-marca-suave">
        Abrir la caja del vendedor
      </Link>
      <p className="mt-4 text-center text-slate-600">Versión de prueba</p>
    </Entrada>
  );
}
