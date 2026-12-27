import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { validarEntorno } from "@/composicion/entorno";
import { politicaContenido } from "@/composicion/politica-contenido";

const entorno = validarEntorno(process.env);
const CON_SESION = /^\/(panel|ingresar|superadmin|cambiar-clave)(\/|$)/;

export async function proxy(solicitud: NextRequest) {
  const politica = politicaContenido({
    nonce: Buffer.from(crypto.randomUUID()).toString("base64"),
    urlSupabase: entorno.NEXT_PUBLIC_SUPABASE_URL,
    urlApp: entorno.NEXT_PUBLIC_APP_URL,
    desarrollo: process.env.NODE_ENV === "development",
  });

  const continuar = () => {
    // Next.js lee la política de la solicitud para firmar sus propios scripts.
    const encabezados = new Headers(solicitud.headers);
    encabezados.set("Content-Security-Policy", politica);
    const respuesta = NextResponse.next({ request: { headers: encabezados } });
    respuesta.headers.set("Content-Security-Policy", politica);
    return respuesta;
  };

  let respuesta = continuar();
  if (!CON_SESION.test(solicitud.nextUrl.pathname)) return respuesta;

  // Renueva la sesión del dueño. El permiso se comprueba en cada página.
  const cliente = createServerClient(
    entorno.NEXT_PUBLIC_SUPABASE_URL,
    entorno.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => solicitud.cookies.getAll(),
        setAll(nuevas, encabezados) {
          nuevas.forEach(({ name, value }) => solicitud.cookies.set(name, value));
          respuesta = continuar();
          nuevas.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
          Object.entries(encabezados).forEach(([nombre, valor]) => respuesta.headers.set(nombre, valor));
        },
      },
    },
  );
  await cliente.auth.getClaims();
  respuesta.headers.set("Cache-Control", "private, no-store");
  return respuesta;
}

export const config = { matcher: ["/((?!_next/static|_next/image|lector/|favicon.ico|icono-|ingreso\\.webp).*)"] };
