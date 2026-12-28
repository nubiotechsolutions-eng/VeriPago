import { verFoto } from "@/composicion/fotos";

export async function GET(solicitud: Request, { params }: { params: Promise<{ id: string }> }) {
  return verFoto(solicitud, (await params).id);
}
