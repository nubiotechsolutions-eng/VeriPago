package pe.nubio.veripago

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.browser.trusted.TrustedWebActivityIntentBuilder
import com.google.androidbrowserhelper.trusted.TwaLauncher

/** Abre VeriPago directo, en una sola ventana. Solo se detiene aquí si hay una versión nueva. */
class Inicio : PantallaBase() {
    private var web: TwaLauncher? = null
    private var abierta = false
    private lateinit var destino: Uri

    private val reloj = Handler(Looper.getMainLooper())
    private var visto: Any? = null
    private val seguir = object : Runnable {
        override fun run() {
            if (visto != Actualizacion.estado) pintar()
            reloj.postDelayed(this, 500)
        }
    }

    override fun onCreate(estado: Bundle?) {
        super.onCreate(estado)
        Voz.preparar(this)
        preparar()
        // Un enlace de VeriPago, por ejemplo el código que el vendedor recibe por WhatsApp.
        val enlace = intent.data?.takeIf { "${it.scheme}://${it.authority}" == BuildConfig.WEB }
        destino = enlace ?: Uri.parse("${BuildConfig.WEB}/abrir")
        // Con un enlace no se interrumpe. Lo que se sabe viene de la búsqueda anterior: abrir no espera a internet.
        if (enlace == null && Actualizacion.recordar(this)) { pintar(); reloj.post(seguir) } else entrar()
        Actualizacion.buscar(this)
    }

    /** Se volvió atrás desde la web: no queda nada que mostrar. */
    override fun onRestart() { super.onRestart(); if (abierta) finish() }
    override fun onDestroy() { reloj.removeCallbacks(seguir); web?.destroy(); super.onDestroy() }

    private fun pintar() {
        val e = Actualizacion.estado
        visto = e
        lista.removeAllViews()
        texto("VeriPago", 28f, TINTA, true)
        tarjeta(AZUL_SUAVE) {
            texto("Hay una versión nueva", 18f, TINTA, true, it)
            when (e) {
                is Actualizacion.Estado.Descargando -> texto("Descargando… ${e.porcentaje} %", 15f, TINTA, en = it)
                is Actualizacion.Estado.Instalando -> texto("Instalando… Si Android pregunta, toca Actualizar.", 15f, TINTA, en = it)
                is Actualizacion.Estado.Fallo -> texto("No se pudo actualizar. Revisa tu internet. Si Android la bloquea, pide ayuda a quien te instaló VeriPago.", 15f, ROJO, en = it)
                else -> texto("No pierdes tu sesión ni el lector vinculado.", 15f, TINTA, en = it)
            }
            if (e is Actualizacion.Estado.Disponible || e is Actualizacion.Estado.Fallo) boton("Actualizar", true, it) { instalar() }
        }
        boton("Ahora no", false) { entrar() }
    }

    /** Android pide permitirlo una vez, porque la app no viene de una tienda. */
    private fun instalar() {
        if (packageManager.canRequestPackageInstalls()) Actualizacion.instalar(this)
        else startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
        pintar()
    }

    /** Sin este permiso no suena nada. Se pide una vez, antes de entrar. */
    private fun entrar() {
        reloj.removeCallbacks(seguir)
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
        } else {
            abrir()
        }
    }

    override fun onRequestPermissionsResult(codigo: Int, permisos: Array<out String>, respuestas: IntArray) {
        super.onRequestPermissionsResult(codigo, permisos, respuestas)
        abrir()
    }

    private fun abrir() {
        if (web != null) return
        lista.removeAllViews()
        // Chrome si está: ahí quedan la sesión y las notificaciones. Si no, el navegador que tenga.
        val conChrome = runCatching { packageManager.getApplicationInfo(CHROME, 0).enabled }.getOrDefault(false)
        web = (if (conChrome) TwaLauncher(this, CHROME) else TwaLauncher(this)).apply {
            launch(TrustedWebActivityIntentBuilder(destino), null, null) { abierta = true }
        }
    }

    private companion object { const val CHROME = "com.android.chrome" }
}
