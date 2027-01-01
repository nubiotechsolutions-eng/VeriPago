package pe.nubio.veripago

import android.app.Activity
import android.content.ClipboardManager
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowInsets
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Dice si el lector funciona y, si no, qué falta. */
class Pantalla : Activity() {
    private lateinit var lista: LinearLayout
    private val reloj = Handler(Looper.getMainLooper())
    private val repintar = object : Runnable {
        override fun run() { if (!escribiendo) pintar(); reloj.postDelayed(this, 2_000) }
    }
    private var escribiendo = false

    override fun onCreate(estado: Bundle?) {
        super.onCreate(estado)
        lista = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(20), dp(20), dp(32)) }
        val marco = ScrollView(this).apply { addView(lista); clipToPadding = false }
        marco.setOnApplyWindowInsetsListener { v, i ->
            if (Build.VERSION.SDK_INT >= 30) {
                val b = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime())
                v.setPadding(b.left, b.top, b.right, b.bottom)
            } else {
                @Suppress("DEPRECATION")
                v.setPadding(i.systemWindowInsetLeft, i.systemWindowInsetTop, i.systemWindowInsetRight, i.systemWindowInsetBottom)
            }
            i
        }
        setContentView(marco)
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
        val reciente = System.currentTimeMillis() - ajustes.ultimaSenal < 12 * 60_000
        val bien = lee && bateria && reciente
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
        boton("Cambiar la credencial", false) { escribiendo = true; lista.removeAllViews(); texto("VeriPago", 26f, TINTA, true); vincular(false) }
    }

    private fun vincular(revocado: Boolean) {
        escribiendo = true
        if (revocado) texto("Este celular se desconectó desde el panel. Vincúlalo otra vez.", 16f, ROJO, true)
        texto("Vincular este celular", 20f, TINTA, true)
        texto("En el panel abre Sucursales → Ver datos de conexión. Copia el «Encabezado Authorization» y pégalo aquí.", 16f, TINTA)
        val campo = EditText(this).apply {
            hint = "Bearer …"
            setSelectAllOnFocus(true)
            // Visible solo mientras se pega, y sin que el teclado lo aprenda.
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            contentDescription = "Encabezado Authorization"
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
            if (credencial == null) { aviso.text = "No parece el encabezado del panel. Cópialo completo con su botón Copiar."; return@boton }
            b.isEnabled = false
            aviso.text = "Comprobando…"
            Motor.enHilo(this) {
                val http = Motor.senal(this, credencial)
                if (http in 200..299) { Ajustes(this).vincular(credencial); Motor.programarSenal(this); Motor.enviarPendientes(this) }
                runOnUiThread {
                    b.isEnabled = true
                    if (http in 200..299) { escribiendo = false; pintar() }
                    else aviso.text = if (http == 401) "VeriPago no reconoce esa credencial. Cópiala otra vez del panel." else "No se pudo conectar. Revisa tu internet e intenta otra vez."
                }
            }
        }
        if (Ajustes(this).vinculado && !revocado) boton("Cancelar", false) { escribiendo = false; pintar() }
    }

    private fun paso(bien: Boolean, titulo: String, detalle: String, accion: String, alTocar: () -> Unit) = tarjeta(Color.WHITE) {
        texto((if (bien) "✓  " else "✗  ") + titulo, 17f, if (bien) VERDE else ROJO, true, it)
        texto(detalle, 15f, GRIS, en = it)
        if (!bien) boton(accion, true, it) { alTocar() }
    }

    private fun tarjeta(fondo: Int, llenar: (LinearLayout) -> Unit) {
        val caja = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(12), dp(16), dp(14))
            background = GradientDrawable().apply { setColor(fondo); cornerRadius = dp(14).toFloat(); setStroke(dp(1), BORDE) }
        }
        llenar(caja)
        lista.addView(caja, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(12) })
    }

    private fun texto(t: String, tam: Float, color: Int, negrita: Boolean = false, en: LinearLayout = lista) = TextView(this).apply {
        text = t; textSize = tam; setTextColor(color); setPadding(0, dp(4), 0, 0)
        if (negrita) typeface = Typeface.DEFAULT_BOLD
        en.addView(this)
    }

    private fun boton(t: String, lleno: Boolean, en: LinearLayout = lista, alTocar: (Button) -> Unit) = Button(this).apply {
        text = t; isAllCaps = false; textSize = 16f; stateListAnimator = null
        setTextColor(if (lleno) Color.WHITE else AZUL)
        background = GradientDrawable().apply { setColor(if (lleno) AZUL else Color.TRANSPARENT); cornerRadius = dp(10).toFloat(); if (!lleno) setStroke(dp(1), AZUL) }
        setOnClickListener { alTocar(this) }
        en.addView(this, LinearLayout.LayoutParams(MATCH_PARENT, dp(50)).apply { topMargin = dp(10) })
    }

    /** Algunos fabricantes quitan pantallas de ajustes: la ficha de la app existe siempre. */
    private fun abrir(i: Intent) { runCatching { startActivity(i) }.onFailure { startActivity(Permisos.ficha(this)) } }
    private fun hora(ms: Long) = SimpleDateFormat("d/M HH:mm:ss", Locale.forLanguageTag("es-PE")).format(Date(ms))
    private fun dp(n: Int) = (n * resources.displayMetrics.density).toInt()

    private companion object {
        val TINTA = Color.parseColor("#0F1B3D"); val GRIS = Color.parseColor("#475569"); val AZUL = Color.parseColor("#1A55D6")
        val VERDE = Color.parseColor("#0B7A45"); val VERDE_SUAVE = Color.parseColor("#DCFAEA"); val BORDE = Color.parseColor("#D5DEEE")
        val ROJO = Color.parseColor("#9F1D1D"); val ROJO_SUAVE = Color.parseColor("#FDECEC")
        val ESTADOS = mapOf(
            "guardado" to "Enviado a VeriPago", "duplicado" to "Ya estaba registrado", "ignorado" to "No es un pago",
            "no_reconocido" to "Enviado, pero con un formato nuevo", Cola.PENDIENTE to "Por enviar", Cola.RECHAZADO to "VeriPago no lo aceptó",
            Cola.LOCAL to "No parece un pago: quedó solo en este celular",
        )
    }
}
