# 005. Caja del vendedor e ingreso del dueño

Fecha: 26/12/2026

- **La sesión de la caja la crea el servidor**, solo tras comprobar un código válido. El documento original proponía sesiones anónimas con CAPTCHA; así nadie puede crear usuarios sin un código y no se depende de otro servicio.
- **El código** tiene 10 símbolos, dura 10 minutos y sirve una vez. Se guarda su hash. En el enlace va tras `#`, parte que no llega a los registros del servidor. Hay 20 intentos por minuto por IP.
- **"Atendido" es un cambio de estado protegido por RLS.** La base anota quién y cuándo. Si dos cajas lo intentan, la segunda no encuentra la fila.
- **La caja lee todo con `leer_caja()`**, que se ejecuta con sus propios permisos.
- **Sin guardar datos para uso sin conexión.** La caja se puede instalar, pero no muestra pagos guardados como actuales.
- **"Sin señal" a los 12 minutos**, igual que el prototipo. Es provisional hasta la Fase 5.
- **El dueño ingresa con correo y contraseña**, con sesión en cookies. Se adelantó de la Fase 3 un panel mínimo: avisos del día, señal del lector y vinculación de cajas. El registro de negocios nuevos sigue en la Fase 3.
