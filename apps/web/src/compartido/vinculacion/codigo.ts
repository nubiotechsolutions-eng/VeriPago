// 32 símbolos sin I, O, 0 ni 1, que se confunden al escribirlos.
const ALFABETO = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const LARGO = 10;
const FORMATO = new RegExp(`^[${ALFABETO}]{${LARGO}}$`);

export const codigoDesdeBytes = (bytes: Uint8Array) =>
  Array.from(bytes.subarray(0, LARGO), (b) => ALFABETO[b % 32]).join("");

export const generarCodigo = () => codigoDesdeBytes(crypto.getRandomValues(new Uint8Array(LARGO)));

/** Lee un código escrito a mano, con o sin guion, o el enlace de un QR. */
export function leerCodigo(entrada: string): string | null {
  const valor = /#codigo=([^&]+)/.exec(entrada)?.[1] ?? entrada;
  const codigo = valor.replace(/[\s-]/g, "").toUpperCase();
  return FORMATO.test(codigo) ? codigo : null;
}

export const mostrarCodigo = (codigo: string) => `${codigo.slice(0, 5)}-${codigo.slice(5)}`;

/** Va tras "#": el navegador no envía esa parte al servidor ni a sus registros. */
export const enlaceCaja = (urlApp: string, codigo: string) =>
  `${new URL(urlApp).origin}/caja#codigo=${codigo}`;
