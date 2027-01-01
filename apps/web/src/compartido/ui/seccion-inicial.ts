const CLAVE = "veripago-seccion";

/** La app de Android abre donde se trabajó la última vez: el vendedor vuelve a su caja y el dueño, a su panel. */
export function recordarSeccion(seccion: "caja" | "panel") {
  try {
    localStorage.setItem(CLAVE, seccion);
  } catch {
    // Sin permiso para guardar: abrirá en el ingreso.
  }
}

export function rutaInicial(): string {
  try {
    return localStorage.getItem(CLAVE) === "caja" ? "/caja" : "/ingresar";
  } catch {
    return "/ingresar";
  }
}
