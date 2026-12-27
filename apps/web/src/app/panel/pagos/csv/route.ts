import { descargarPagos } from "@/composicion/negocios";

export async function GET(solicitud: Request) {
  const { csv, nombre } = await descargarPagos(Object.fromEntries(new URL(solicitud.url).searchParams));
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${nombre}"`, "Cache-Control": "private, no-store" },
  });
}
