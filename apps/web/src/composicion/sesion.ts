import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "../compartido/base-de-datos/tipos";
import { entorno } from "./servidor";

/** Cliente con la sesión de la persona, y su id si la sesión es válida. Una sola vez por visita. */
export const leerSesion = cache(async () => {
  const guardadas = await cookies();
  const cliente = createServerClient<Database>(
    entorno.NEXT_PUBLIC_SUPABASE_URL,
    entorno.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => guardadas.getAll(),
        setAll(nuevas) {
          try {
            nuevas.forEach(({ name, value, options }) => guardadas.set(name, value, options));
          } catch {
            // Una página no puede escribir cookies: las renueva proxy.ts.
          }
        },
      },
    },
  );
  // getClaims comprueba la firma; getSession no lo hace.
  const { data } = await cliente.auth.getClaims();
  const claims = data?.claims;
  return {
    cliente,
    usuarioId: claims?.sub ?? null,
    correo: claims?.email ?? "",
    debeCambiarClave: claims?.app_metadata?.cambiar_clave === true,
  };
});
