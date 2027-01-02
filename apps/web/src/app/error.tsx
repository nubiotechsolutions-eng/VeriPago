"use client";

import { BOTON } from "@/compartido/ui/botones";
import { Entrada } from "@/compartido/ui/entrada";

export default function Falla() {
  return (
    <Entrada titulo="Algo no cargó bien" texto="Tus datos están guardados. Revisa el internet e intenta otra vez.">
      <button type="button" onClick={() => window.location.reload()} className={`${BOTON} mt-6 w-full`}>Intentar otra vez</button>
    </Entrada>
  );
}
