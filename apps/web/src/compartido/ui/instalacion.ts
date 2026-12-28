/** Lo que ofrece Chrome cuando la app se puede instalar y todavía no lo está. */
type Oferta = Event & { prompt(): Promise<unknown>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
export type Instalacion = "directa" | "iphone" | null;

const YA_LA_TIENE = "veripago-app-instalada";
let oferta: Oferta | null = null;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());

// Se escucha al cargar la web: Chrome lo ofrece una sola vez, antes de que se vea el botón.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    oferta = e as Oferta;
    avisar();
  });
  window.addEventListener("appinstalled", () => {
    oferta = null;
    avisar();
  });
}

export function escucharInstalacion(alCambiar: () => void) {
  oyentes.add(alCambiar);
  return () => void oyentes.delete(alCambiar);
}

/** Nulo si ya está instalada, si se abrió desde su ícono o si el navegador no puede instalarla. */
export function leerInstalacion(): Instalacion {
  const abiertaComoApp = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  if (abiertaComoApp) return null;
  if (oferta) return "directa";
  return /iPhone|iPad/.test(navigator.userAgent) && !marcada() ? "iphone" : null;
}

export async function instalar() {
  const actual = oferta;
  if (!actual) return;
  await actual.prompt();
  await actual.userChoice;
  // Cada oferta sirve una vez. Si no aceptó, Chrome la vuelve a hacer en otra visita.
  oferta = null;
  avisar();
}

/** El iPhone no dice si ya está instalada: lo dice la persona, una vez. */
export function marcarInstalada() {
  try {
    localStorage.setItem(YA_LA_TIENE, "si");
  } catch {
    // Navegación privada: volverá a ofrecerla.
  }
  avisar();
}
function marcada() {
  try {
    return localStorage.getItem(YA_LA_TIENE) !== null;
  } catch {
    return false;
  }
}
