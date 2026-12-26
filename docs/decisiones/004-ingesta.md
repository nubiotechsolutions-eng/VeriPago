# 004. Ingesta de avisos

Fecha: 26/12/2026

- **Solo el formato confirmado es un pago.** Decimales, miles o un texto distinto quedan como "no reconocido" hasta tener un ejemplo real.
- **El negocio sale del dispositivo**, nunca de lo que envía quien llama.
- **El aviso en vivo lo emite un disparador** en la misma transacción que guarda el pago. No lleva datos. Si Realtime falla, el pago se guarda igual y la caja lo encuentra en su consulta periódica.
- **Límites:** 60 solicitudes por minuto por dispositivo y 600 por IP. El de IP es alto porque muchos celulares del mismo operador comparten dirección. La IP se guarda resumida y se borra después de una hora, al llegar nuevas solicitudes.
- **MacroDroid** usa una ruta aparte. Un reintento después de 2 minutos se guardaría como otro pago; la app de la Fase 5 lo evita con `eventoId`.
- **Una caja revocada** deja de leer datos en la siguiente consulta. Puede seguir recibiendo la señal vacía hasta que se renueve su sesión, una hora como máximo.
