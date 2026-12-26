import type { Metadata } from "next";
import type { ReactNode } from "react";
import { NOMBRE_PRODUCTO } from "@/compartido/config/producto";
import "./globals.css";

// La política de contenido usa un código distinto en cada visita.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: NOMBRE_PRODUCTO,
  description: "Avisos de pago para el vendedor, sin acceso a la cuenta del dueño.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-PE">
      <body className="bg-stone-100 text-stone-900 antialiased">{children}</body>
    </html>
  );
}
