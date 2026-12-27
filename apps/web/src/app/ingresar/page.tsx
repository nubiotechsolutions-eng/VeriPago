import { redirect } from "next/navigation";
import { Ingreso } from "@/composicion/acceso-navegador";
import { leerSesion } from "@/composicion/sesion";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { Icono } from "@/compartido/ui/iconos";
import { LogoAbierto, Ondas } from "@/compartido/ui/marca";

export const metadata = { title: `Ingresar · ${NOMBRE_PRODUCTO}` };

const VENTAJAS = [
  ["Avisos en vivo", "Mira cada Yape en segundos."],
  ["Caja cuadrada", "Registra efectivo, ingresos y gastos del turno."],
  ["Cuenta protegida", "El vendedor nunca ve tu saldo ni tu banco."],
];

export default async function PaginaIngresar() {
  if ((await leerSesion()).usuarioId) redirect("/panel");
  return (
    <div className="min-h-dvh bg-white lg:grid lg:grid-cols-2">
      <aside className="hidden flex-col justify-between gap-6 overflow-hidden bg-portada py-8 text-white lg:flex">
        <div className="px-8 xl:px-12">
          <p className="flex items-center gap-3 text-2xl font-bold"><Ondas enBlanco className="h-9" />{NOMBRE_PRODUCTO}</p>
          <p className="mt-8 text-3xl font-bold leading-tight xl:text-4xl">¡Aviso en segundos, sin dar acceso a tu cuenta!</p>
          <p className="mt-3 text-lg">Tus vendedores ven cada pago en su pantalla y tu cuenta sigue siendo solo tuya.</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- ilustración propia, ya optimizada */}
        <img src="/ingreso.webp" alt="" width={1344} height={563} className="w-full" />
        <ul className="space-y-2 px-8 xl:px-12">
          {VENTAJAS.map(([titulo, texto]) => (
            <li key={titulo} className="flex gap-2"><Icono nombre="listo" className="mt-0.5 size-5 text-exito-vivo" /><span><strong>{titulo}</strong> · {texto}</span></li>
          ))}
        </ul>
      </aside>
      <main className="flex min-h-dvh flex-col items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="text-center">
            <LogoAbierto />
            <h1 className="mt-6 text-2xl font-bold text-tinta">Ingresa a tu negocio</h1>
            <p className="mt-1 text-slate-600">Mira tus pagos y cuadra tu caja.</p>
          </div>
          <Ingreso />
          <a href="/caja" className="mt-4 block rounded-lg border-2 border-slate-400 p-3 text-center font-semibold text-tinta hover:bg-slate-50">Soy vendedor: abrir la caja</a>
        </div>
      </main>
    </div>
  );
}
