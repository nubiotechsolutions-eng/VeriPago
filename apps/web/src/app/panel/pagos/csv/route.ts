import { descargarPagos } from "@/composicion/negocios";

export async function GET(solicitud: Request) {
  const reporte = await descargarPagos(Object.fromEntries(new URL(solicitud.url).searchParams));
  if (!reporte) return new Response("Descargaste muchos reportes seguidos. Espera un minuto.", { status: 429, headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "60" } });
  const { csv, nombre } = reporte;
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${nombre}"`, "Cache-Control": "private, no-store" },
  });
}
