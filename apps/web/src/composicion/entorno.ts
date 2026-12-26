import { z } from "zod";

const obligatoria = z.string().trim().min(1);
const direccion = z.url({ protocol: /^https?$/ });

const esquema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: direccion,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: obligatoria.refine(
    (clave) => !clave.startsWith("sb_secret_"),
  ),
  NEXT_PUBLIC_APP_URL: direccion,
  SUPABASE_SECRET_KEY: obligatoria,
  SENTRY_DSN: z.union([z.literal(""), direccion]).optional(),
});

export type Entorno = z.infer<typeof esquema>;

/** El error nombra las variables, pero nunca muestra sus valores. */
export function validarEntorno(
  variables: Record<string, string | undefined>,
): Entorno {
  const resultado = esquema.safeParse(variables);
  if (resultado.success) return resultado.data;

  const nombres = [...new Set(resultado.error.issues.map((i) => String(i.path[0])))];
  throw new Error(
    `Variables de entorno ausentes o inválidas: ${nombres.join(", ")}. Revisa apps/web/.env.example.`,
  );
}
