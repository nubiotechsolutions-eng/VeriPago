import { createBrowserClient } from "@supabase/ssr";

/** La sesión del dueño en el navegador. La librería reutiliza un solo cliente. */
export const crearClienteNavegador = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
