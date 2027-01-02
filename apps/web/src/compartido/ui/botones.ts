const LLENO = "rounded-lg text-center font-semibold text-white disabled:opacity-60";
/** La acción principal de la pantalla. */
export const BOTON = `${LLENO} bg-boton px-4 py-3 hover:bg-boton-fuerte`;
/** Para entrar: ocupa todo el ancho. */
export const BOTON_GRANDE = `${LLENO} block w-full bg-boton p-4 text-lg hover:bg-boton-fuerte`;
/** Último paso de algo que no se deshace fácil. */
export const BOTON_ALERTA = `${LLENO} bg-alerta px-4 py-3`;

// Toda acción se ve como un botón, nunca como texto subrayado.
const BORDE = "inline-flex items-center justify-center rounded-lg border-2 bg-superficie text-center font-semibold disabled:opacity-60";
const AZUL = "border-marca text-marca hover:bg-marca-suave";
export const BOTON_SECUNDARIO = `${BORDE} ${AZUL} px-4 py-2`;
/** Quitar, anular o desactivar. */
export const BOTON_PELIGRO = `${BORDE} border-red-800 text-red-800 hover:bg-red-50 px-4 py-2`;
/** Cancelar, cerrar o volver. */
export const BOTON_NEUTRO = `${BORDE} border-slate-400 text-tinta hover:bg-slate-50 px-4 py-2`;
/** Dentro de una lista o junto a un texto. */
export const BOTON_CHICO = `${BORDE} ${AZUL} px-3 py-1 text-sm`;
