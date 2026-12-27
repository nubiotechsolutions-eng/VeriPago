type Opciones = {
  nonce: string;
  urlSupabase: string;
  urlApp: string;
  desarrollo: boolean;
};

/** Solo se ejecutan scripts propios y solo se conecta con nuestra base. */
export function politicaContenido({ nonce, urlSupabase, urlApp, desarrollo }: Opciones): string {
  const supabase = new URL(urlSupabase).origin;
  const supabaseEnVivo = supabase.replace(/^http/, "ws");

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${desarrollo ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${desarrollo ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self' blob: data:",
    // El lector de texto de las fotos corre aparte, con archivos propios.
    "worker-src 'self'",
    "font-src 'self'",
    `connect-src 'self' ${supabase} ${supabaseEnVivo}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(urlApp.startsWith("https://") ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}
