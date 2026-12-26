import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";

export default function Inicio() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-3 p-6">
      <h1 className="text-3xl font-bold">{NOMBRE_PRODUCTO}</h1>
      <p className="text-lg text-stone-700">
        El vendedor verá el aviso de pago en su pantalla, sin acceso a la cuenta del dueño.
      </p>
      <p className="text-stone-600">En construcción.</p>
    </main>
  );
}
