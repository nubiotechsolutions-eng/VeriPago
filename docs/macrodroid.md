# MacroDroid como lector temporal

Se usa hasta la Fase 5. La credencial identifica al celular: no la publiques ni la incluyas en capturas.

## Aviso de pago

- Disparador: notificación recibida de la aplicación Yape.
- Acción: solicitud HTTP `POST` a `https://<web>/api/v1/macrodroid`.
- Encabezado: `Authorization` con el valor `Bearer <credencial>`.
- Tipo de contenido: `text/plain; charset=utf-8`.
- Cuerpo: el título de la notificación en la primera línea y su texto desde la segunda. Elige ambos con el selector de variables de MacroDroid.

| Respuesta | Significado |
|---|---|
| 200 `guardado` | Pago nuevo |
| 200 `duplicado` | Mismo pagador, monto y código en los últimos 2 minutos |
| 200 `ignorado` | No parece un pago |
| 202 `no_reconocido` | Parece un pago, pero su formato no está confirmado |
| 401 | Credencial inválida o revocada |

## Señal

Solicitud `POST` periódica a `https://<web>/api/v1/senal` con el mismo encabezado y sin cuerpo.
