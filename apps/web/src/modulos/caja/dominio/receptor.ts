/**
 * A quién se yapeó, según la pantalla de quien paga: "¡Yapeaste!", el monto y debajo el nombre.
 * En "¡Te Yapearon!" sale el nombre del cliente, así que no sirve.
 */
export function leerReceptor(texto: string): string | null {
  const lineas = texto.split("\n").map((l) => l.trim()).filter(Boolean);
  const inicio = lineas.findIndex((l) => /yapeaste/i.test(l));
  if (inicio < 0) return null;
  const resto = lineas.slice(inicio + 1);
  const fecha = resto.findIndex((l) => /\d.*20\d\d|segurid/i.test(l));
  if (fecha < 0) return null;
  const nombres = resto.slice(0, fecha).filter((l) => /^\p{L}[\p{L}.' ]+\*?$/u.test(l) && l.includes(" ") && !/compartir/i.test(l));
  return nombres.length === 1 ? nombres[0]! : null;
}

const palabras = (nombre: string) =>
  nombre.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z ]/g, " ").split(" ").filter(Boolean);

/** Cuántas letras hay que cambiar para pasar de una palabra a la otra. */
function diferencia(a: string, b: string): number {
  let fila = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) nueva.push(Math.min(fila[j]! + 1, nueva[j - 1]! + 1, fila[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)));
    fila = nueva;
  }
  return fila[b.length]!;
}

/** Solo dice que es otro si alguna palabra no se parece en nada: una letra mal leída no basta. Yape acorta el apellido. */
export function esOtroReceptor(leido: string | null, configurado: string | null): boolean {
  if (!leido || !configurado) return false;
  const [a, b] = [palabras(leido), palabras(configurado)];
  return a.slice(0, b.length).some((palabra, i) => {
    const largo = Math.min(palabra.length, b[i]!.length);
    return diferencia(palabra.slice(0, largo), b[i]!.slice(0, largo)) > largo / 2;
  });
}
