import { NextResponse, type NextRequest } from "next/server";
import { validarEntorno } from "@/composicion/entorno";
import { politicaContenido } from "@/composicion/politica-contenido";

const entorno = validarEntorno(process.env);

export function proxy(solicitud: NextRequest) {
  const politica = politicaContenido({
    nonce: Buffer.from(crypto.randomUUID()).toString("base64"),
    urlSupabase: entorno.NEXT_PUBLIC_SUPABASE_URL,
    urlApp: entorno.NEXT_PUBLIC_APP_URL,
    desarrollo: process.env.NODE_ENV === "development",
  });

  // Next.js lee la política de la solicitud para firmar sus propios scripts.
  const encabezados = new Headers(solicitud.headers);
  encabezados.set("Content-Security-Policy", politica);

  const respuesta = NextResponse.next({ request: { headers: encabezados } });
  respuesta.headers.set("Content-Security-Policy", politica);
  return respuesta;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
