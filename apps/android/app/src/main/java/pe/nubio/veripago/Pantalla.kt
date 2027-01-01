package pe.nubio.veripago

import android.app.AlertDialog
import android.content.ClipboardManager
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.EditText
import android.widget.LinearLayout
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Dice si el lector funciona y, si no, qué falta. Se abre desde el panel del administrador, encima de él. */
class Pantalla : PantallaBase() {
    private val reloj = Handler(Looper.getMainLooper())
    private val repintar = object : Runnable {
        override fun run() { if (!escribiendo) pintar(); reloj.postDelayed(this, 2_000) }
    }
    private var escribiendo = false

    override fun onCreate(estado: Bundle?) {
        super.onCreate(estado)
        preparar()
        recibir(intent)
    }

    override fun onResume() {
        super.onResume()
        reloj.post(repintar)
        if (Ajustes(this).vinculado) {
            Motor.programarSenal(this)
            Motor.enHilo(this) { Motor.enviarPendientes(this); Motor.senal(this) }
        }
    }

    override fun onPause() { super.onPause(); reloj.removeCallbacks(repintar) }

    private fun pintar() {
        val ajustes = Ajustes(this)
        lista.removeAllViews()
        texto("VeriPago", 26f, TINTA, true)
        texto("Lector de Yapes · versión ${BuildConfig.VERSION_NAME}", 14f, GRIS)

        if (!ajustes.vinculado || ajustes.revocado) return vincular(ajustes.revocado)

        val lee = Permisos.lee(this)
        val bateria = Permisos.sinRestricciones(this)
        val reciente = ajustes.conectado
        val bien = ajustes.funciona(this)
        tarjeta(if (bien) VERDE_SUAVE else ROJO_SUAVE) {
            texto(if (bien) "Todo listo: leyendo Yapes" else "Falta completar algo", 19f, if (bien) VERDE else ROJO, true, it)
            texto(if (ajustes.ultimaSenal == 0L) "Todavía sin conexión con VeriPago" else "Última conexión: ${hora(ajustes.ultimaSenal)}", 15f, TINTA, en = it)
        }
        paso(lee, "Leer notificaciones", "Solo se usan las de Yape.", "Dar permiso") { abrir(Permisos.pedirLectura(this)) }
        if (!lee) {
            texto("¿Android no te deja? Abre la ficha de la app, toca ⋮ arriba a la derecha y elige Permitir ajustes restringidos.", 14f, GRIS)
            boton("Abrir la ficha de la app", false) { abrir(Permisos.ficha(this)) }
        }
        paso(bateria, "Batería sin restricciones", "Evita que el celular cierre el lector.", "Permitir") { abrir(Permisos.pedirBateria(this)) }
        paso(reciente, "Conexión con VeriPago", "Se comprueba cada 5 minutos.", "Comprobar") { Motor.enHilo(this) { Motor.senal(this) } }

        val avisos = Cola.de(this).ultimos()
        texto("Últimos avisos de Yape", 19f, TINTA, true)
        if (avisos.isEmpty()) texto("Todavía no llegó ninguno desde que vinculaste este celular.", 15f, GRIS)
        avisos.forEach { a ->
            tarjeta(Color.WHITE) {
                texto("${hora(a.cuando)} · ${ESTADOS[a.estado] ?: a.estado}", 14f, if (a.estado == "guardado") VERDE else GRIS, true, it)
                texto(a.titulo.ifEmpty { "(sin título)" }, 15f, TINTA, true, it)
                texto(a.texto.ifEmpty { "(sin texto)" }, 15f, TINTA, en = it)
            }
        }
        boton("Volver al panel", true) { finish() }
        boton("Cambiar la credencial", false) { escribiendo = true; lista.removeAllViews(); texto("VeriPago", 26f, TINTA, true); vincular(false) }
    }

    private fun vincular(revocado: Boolean) {
        escribiendo = true
        if (revocado) texto("Este celular se desconectó desde el panel. Vincúlalo otra vez.", 16f, ROJO, true)
        texto("Vincular este celular", 20f, TINTA, true)
        texto("En el panel abre Sucursales → Ver datos de conexión y toca «Vincular este celular». Si lo ves en otro equipo, escanea el QR con la cámara.\n\nTambién puedes copiar la credencial y pegarla aquí.", 16f, TINTA)
        val campo = EditText(this).apply {
            hint = "Credencial"
            setSelectAllOnFocus(true)
            // Visible solo mientras se pega, y sin que el teclado lo aprenda.
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            contentDescription = "Credencial"
            importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO
        }
        lista.addView(campo, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
        boton("Pegar lo copiado", false) {
            val copiado = getSystemService(ClipboardManager::class.java).primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(this)
            // Reemplaza: pegar dos veces no junta los textos.
            campo.setText(copiado ?: "")
        }
        val aviso = texto("", 15f, ROJO)
        boton("Vincular", true) { b ->
            val credencial = Reglas.leerCredencial(campo.text.toString())
            if (credencial == null) { aviso.text = "No parece la credencial del panel. Cópiala completa con su botón Copiar."; return@boton }
            b.isEnabled = false
            aviso.text = "Comprobando…"
            conectar(credencial) { falla -> b.isEnabled = true; aviso.text = falla }
        }
        if (Ajustes(this).vinculado && !revocado) boton("Cancelar", false) { escribiendo = false; pintar() }
    }

    /** Solo la guarda si VeriPago la reconoce. */
    private fun conectar(credencial: String, alFallar: (String) -> Unit) = Motor.enHilo(this) {
        val http = Motor.senal(this, credencial)
        if (http in 200..299) { Ajustes(this).vincular(credencial); Motor.programarSenal(this); Motor.enviarPendientes(this) }
        runOnUiThread {
            if (isDestroyed) return@runOnUiThread
            if (http in 200..299) { escribiendo = false; pintar() }
            else alFallar(if (http == 401) "VeriPago no reconoce esa credencial. Cópiala otra vez del panel." else "No se pudo conectar. Revisa tu internet e intenta otra vez.")
        }
    }

    override fun onNewIntent(nuevo: Intent) { super.onNewIntent(nuevo); recibir(nuevo) }

    /** Desde el botón o el QR del panel. Pregunta siempre: cualquier página podría abrir este enlace. */
    private fun recibir(i: Intent) {
        val credencial = i.data?.takeIf { it.scheme == "veripago" && it.host == "vincular" }?.getQueryParameter("c")?.let(Reglas::leerCredencial) ?: return
        i.data = null
        AlertDialog.Builder(this).setTitle("¿Vincular este celular?")
            .setMessage("Leerá los Yapes que lleguen aquí y los enviará a tu negocio. Acepta solo si acabas de pedirlo desde tu panel." +
                if (Ajustes(this).vinculado) "\n\nReemplaza la conexión actual." else "")
            .setNegativeButton("Cancelar", null)
            .setPositiveButton("Vincular") { _, _ ->
                conectar(credencial) { falla -> AlertDialog.Builder(this).setMessage(falla).setPositiveButton("Entendido", null).show() }
            }.show()
    }

    private fun paso(bien: Boolean, titulo: String, detalle: String, accion: String, alTocar: () -> Unit) = tarjeta(Color.WHITE) {
        texto((if (bien) "✓  " else "✗  ") + titulo, 17f, if (bien) VERDE else ROJO, true, it)
        texto(detalle, 15f, GRIS, en = it)
        if (!bien) boton(accion, true, it) { alTocar() }
    }

    /** Algunos fabricantes quitan pantallas de ajustes: la ficha de la app existe siempre. */
    private fun abrir(i: Intent) { runCatching { startActivity(i) }.onFailure { startActivity(Permisos.ficha(this)) } }
    private fun hora(ms: Long) = SimpleDateFormat("d/M HH:mm:ss", Locale.forLanguageTag("es-PE")).format(Date(ms))

    private companion object {
        val ESTADOS = mapOf(
            "guardado" to "Enviado a VeriPago", "duplicado" to "Ya estaba registrado", "ignorado" to "No es un pago",
            "no_reconocido" to "Enviado, pero con un formato nuevo", Cola.PENDIENTE to "Por enviar", Cola.RECHAZADO to "VeriPago no lo aceptó",
            Cola.LOCAL to "No parece un pago: quedó solo en este celular",
        )
    }
}
