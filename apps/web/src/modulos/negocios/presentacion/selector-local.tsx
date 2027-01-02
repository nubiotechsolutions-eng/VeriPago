"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { BOTON } from "../../../compartido/ui/botones";
import { COOKIE_LOCAL } from "../dominio/panel";

/** Solo recuerda qué mirar: el servidor vuelve a comprobar que sea un local propio. */
const recordar = (id: string) => {
  document.cookie = `${COOKIE_LOCAL}=${id}; path=/panel; max-age=31536000; samesite=lax`;
};

export function IrALocal({ id }: { id: string }) {
  const router = useRouter();
  return (
    <button
      type="button" className={BOTON}
      onClick={() => {
        recordar(id);
        router.push("/panel");
        // Inicio pudo quedar guardado con el local anterior.
        router.refresh();
      }}
    >
      Ver sus pagos de hoy
    </button>
  );
}

export function SelectorLocal({ locales, actual }: { locales: { id: string; texto: string }[]; actual: string }) {
  const router = useRouter();
  const [cambiando, cambiar] = useTransition();
  const elegir = (id: string) => {
    recordar(id);
    cambiar(() => router.refresh());
  };
  return (
    <label className="block w-full text-sm font-semibold sm:w-80">
      {cambiando ? "Cambiando…" : "Local que estás viendo"}
      <select key={actual} defaultValue={actual} disabled={cambiando} onChange={(x) => elegir(x.target.value)} className="mt-1 block w-full rounded-lg border-2 border-marca bg-superficie p-2.5 text-base font-semibold text-tinta">
        {locales.map((l) => <option key={l.id} value={l.id}>{l.texto}</option>)}
      </select>
    </label>
  );
}
