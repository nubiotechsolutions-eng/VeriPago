"use client";

import { useState } from "react";
import { BOTON } from "./campo";
import { Modal } from "./modal";

export function VerFoto({ pagoId, pagador }: { pagoId: string; pagador: string }) {
  const [abierta, setAbierta] = useState(false);
  const [falla, setFalla] = useState(false);
  const ruta = `/panel/pagos/${pagoId}/foto`;
  return (
    <>
      <button type="button" onClick={() => { setFalla(false); setAbierta(true); }} aria-label={`Ver foto del pago de ${pagador}`} className="block py-1 text-sm font-semibold text-marca underline">Ver foto</button>
      {abierta && (
        <Modal titulo={`Foto del pago de ${pagador}`} cerrar={() => setAbierta(false)}>
          {falla ? <p role="alert" className="text-red-800">No se pudo abrir la foto. Intenta otra vez.</p> : (
            // eslint-disable-next-line @next/next/no-img-element -- Es privada: no debe pasar por el optimizador de imágenes.
            <img src={ruta} alt="Foto que tomó el vendedor" onError={() => setFalla(true)} className="mx-auto max-h-[65dvh] rounded-lg" />
          )}
          <a href={`${ruta}?descargar=1`} download className={`${BOTON} mt-4 block text-center`}>Descargar</a>
        </Modal>
      )}
    </>
  );
}
