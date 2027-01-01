import { enAppAndroid } from "../../../compartido/ui/app-android";
import { textoVoz } from "../dominio/voz";

// Tono y voz son independientes: si el navegador no tiene uno, usa el otro.
let audio: AudioContext | null = null;
let vozLista = false;

/** El navegador solo permite sonido tras un toque: se llama en cada toque de la pantalla de validar. */
export function activarSonido() {
  if ("AudioContext" in window) {
    audio ??= new AudioContext();
    void audio.resume();
  }
  if (!vozLista && "speechSynthesis" in window) {
    vozLista = true;
    speechSynthesis.speak(new SpeechSynthesisUtterance(" "));
  }
}

export function anunciarConfirmado(montoCentimos: number) {
  if (audio) {
    // iPhone lo suspende al bloquear la pantalla o abrir la cámara.
    void audio.resume();
    const tono = audio.createOscillator();
    const volumen = audio.createGain();
    tono.frequency.value = 880;
    volumen.gain.value = 0.25;
    tono.connect(volumen).connect(audio.destination);
    tono.start();
    tono.stop(audio.currentTime + 0.2);
  }
  decir(textoVoz(montoCentimos));
}

/** Solo en la app de Android, donde lo dice la notificación. Si no tiene permiso para notificar, lo dice la página. En la web no se oye. */
export function anunciarRecibido() {
  if (enAppAndroid() && !("Notification" in window && Notification.permission === "granted")) decir("Pago recibido");
}

function decir(texto: string) {
  if (!("speechSynthesis" in window)) return;
  const voz = new SpeechSynthesisUtterance(texto);
  voz.lang = "es-PE";
  speechSynthesis.speak(voz);
}
