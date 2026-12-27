import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Work_Sans } from "next/font/google";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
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

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-PE" className={fuente.variable}>
      <body className="bg-fondo font-sans text-slate-800 antialiased">{children}</body>
    </html>
  );
}
