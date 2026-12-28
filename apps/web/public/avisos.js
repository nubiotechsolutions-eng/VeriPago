// Muestra la notificación aunque la app esté cerrada. No guarda datos ni pantallas.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (evento) => evento.waitUntil(self.clients.claim()));

self.addEventListener("push", (evento) => {
  const { titulo, texto, ruta } = evento.data.json();
  evento.waitUntil(self.registration.showNotification(titulo, {
    body: texto, icon: "/icono-192.png", vibrate: [200, 100, 200], data: { ruta },
  }));
});

self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const { ruta } = evento.notification.data;
  evento.waitUntil((async () => {
    const inicio = new URL(self.registration.scope).pathname;
    const abiertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const abierta = abiertas.find((v) => new URL(v.url).pathname.startsWith(inicio));
    // Si ya está abierta no la cambia de página: puede haber algo a medio escribir.
    return abierta ? abierta.focus() : self.clients.openWindow(ruta);
  })());
});
