"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { BOTON_NEUTRO } from "../../../compartido/ui/botones";
import { leerCodigo } from "../../../compartido/vinculacion/codigo";

export function LectorQr({ alLeer, alCerrar }: { alLeer: (codigo: string) => void; alCerrar: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const entregar = useEffectEvent(alLeer);

  useEffect(() => {
    let activo = true;
    let camara: MediaStream | null = null;
    let reloj: ReturnType<typeof setTimeout> | undefined;

    const iniciar = async () => {
      try {
        const [{ default: jsQR }, flujo] = await Promise.all([
          import("jsqr"),
          navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }),
        ]);
        camara = flujo;
        if (!activo) return flujo.getTracks().forEach((t) => t.stop());

        const vista = video.current!;
        vista.srcObject = flujo;
        await vista.play();
        const lienzo = document.createElement("canvas");
        const dibujo = lienzo.getContext("2d", { willReadFrequently: true })!;

        const buscar = () => {
          if (!activo) return;
          if (vista.videoWidth) {
            const escala = Math.min(1, 640 / vista.videoWidth);
            lienzo.width = Math.round(vista.videoWidth * escala);
            lienzo.height = Math.round(vista.videoHeight * escala);
            dibujo.drawImage(vista, 0, 0, lienzo.width, lienzo.height);
            const imagen = dibujo.getImageData(0, 0, lienzo.width, lienzo.height);
            const codigo = leerCodigo(jsQR(imagen.data, imagen.width, imagen.height)?.data ?? "");
            if (codigo) return entregar(codigo);
          }
          reloj = setTimeout(buscar, 200);
        };
        buscar();
      } catch {
        if (activo) setError("No se pudo abrir la cámara. Revisa el permiso o escribe el código.");
      }
    };
    void iniciar();
    return () => {
      activo = false;
      clearTimeout(reloj);
      camara?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="mt-4">
      {error ? (
        <p role="alert" className="text-red-800">{error}</p>
      ) : (
        <video ref={video} muted playsInline aria-label="Vista de la cámara" className="aspect-square w-full rounded-lg bg-slate-900 object-cover" />
      )}
      <button type="button" onClick={alCerrar} className={`${BOTON_NEUTRO} mt-3 w-full`}>
        Cerrar cámara
      </button>
    </div>
  );
}
