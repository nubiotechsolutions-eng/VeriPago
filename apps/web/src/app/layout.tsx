import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Work_Sans } from "next/font/google";
import { cookies } from "next/headers";
import { COOKIE_TEMA, NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import { AvisoVersion } from "@/compartido/ui/aviso-version";
import "./globals.css";

// Se descarga al compilar y se sirve desde la propia web.
const fuente = Work_Sans({ subsets: ["latin", "latin-ext"], variable: "--fuente-texto" });

// La política de contenido usa un código distinto en cada visita.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: NOMBRE_PRODUCTO,
  description: "Avisos de pago para el vendedor, sin acceso a la cuenta del dueño.",
  robots: { index: false, follow: false },
};

export default async function Layout({ children }: { children: ReactNode }) {
  const tema = (await cookies()).get(COOKIE_TEMA)?.value === "oscuro" ? "oscuro" : undefined;
  return (
    <html lang="es-PE" className={fuente.variable} data-tema={tema}>
      <body className="bg-fondo font-sans text-slate-800 antialiased">{children}<AvisoVersion /></body>
    </html>
  );
}
