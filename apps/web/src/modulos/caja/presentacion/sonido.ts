import { textoVoz, type PagoCaja } from "../dominio/caja";

// Tono y voz son independientes: si el navegador no tiene uno, usa el otro.
let audio: AudioContext | null = null;

/** El navegador solo permite sonido tras un toque de la persona. */
export function activarSonido() {
  if ("AudioContext" in window) {
    audio ??= new AudioContext();
    void audio.resume();
  }
  if ("speechSynthesis" in window) speechSynthesis.speak(new SpeechSynthesisUtterance(" "));
}

export function anunciar(pago: PagoCaja) {
  if (audio) {
    // iPhone lo suspende al bloquear la pantalla.
    void audio.resume();
    const tono = audio.createOscillator();
    const volumen = audio.createGain();
    tono.frequency.value = 880;
    volumen.gain.value = 0.25;
    tono.connect(volumen).connect(audio.destination);
    tono.start();
    tono.stop(audio.currentTime + 0.2);
  }
  if ("speechSynthesis" in window) {
    const voz = new SpeechSynthesisUtterance(textoVoz(pago));
    voz.lang = "es-PE";
    speechSynthesis.speak(voz);
  }
}
