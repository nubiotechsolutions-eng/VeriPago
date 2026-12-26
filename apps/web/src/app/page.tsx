import Link from "next/link";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";

export default function Inicio() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-3 p-6">
      <h1 className="text-4xl font-bold">{NOMBRE_PRODUCTO}</h1>
      <p className="text-lg text-stone-700">
        El vendedor ve el aviso de pago en su pantalla, sin acceso a la cuenta del dueño.
      </p>
      <Link href="/ingresar" className="mt-4 rounded-lg bg-green-900 p-4 text-center text-lg font-semibold text-white">
        Ingresar
      </Link>
      <Link href="/caja" className="rounded-lg border-2 border-green-900 p-4 text-center text-lg font-semibold text-green-900">
        Abrir la caja del vendedor
      </Link>
      <p className="text-center text-stone-600">Versión de prueba</p>
    </main>
  );
}
