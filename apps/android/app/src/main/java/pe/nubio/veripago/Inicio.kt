package pe.nubio.veripago

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import com.google.androidbrowserhelper.trusted.TwaLauncher

/** Una sola app: el panel, la pantalla del vendedor y el lector. Las dos primeras son la web de siempre, a pantalla completa. */
class Inicio : PantallaBase() {
    private var web: TwaLauncher? = null
    private var pedida: Uri? = null

    override fun onCreate(estado: Bundle?) {
        super.onCreate(estado)
        Voz.preparar(this)
        preparar()
        if (estado == null) recibir(intent)
    }

    override fun onNewIntent(nuevo: Intent) { super.onNewIntent(nuevo); recibir(nuevo) }

    /** Un enlace de VeriPago, por ejemplo el código que el vendedor recibe por WhatsApp. */
    private fun recibir(i: Intent) { i.data?.takeIf { "${it.scheme}://${it.authority}" == BuildConfig.WEB }?.let(::entrar) }

    private val reloj = Handler(Looper.getMainLooper())
    private var visto: Any? = null
    private val seguir = object : Runnable {
        override fun run() {
            if (visto != Actualizacion.estado) pintar()
            reloj.postDelayed(this, 500)
        }
    }

    override fun onResume() {
        super.onResume()
        pintar()
        Actualizacion.buscar(this)
        reloj.post(seguir)
    }

    override fun onPause() { super.onPause(); reloj.removeCallbacks(seguir) }
    override fun onDestroy() { web?.destroy(); super.onDestroy() }

    private fun pintar() {
        lista.removeAllViews()
        texto("VeriPago", 28f, TINTA, true)
        actualizar()
        texto("¿Cómo quieres entrar?", 17f, GRIS)
        boton("Administrador", true) { entrar(Uri.parse("${BuildConfig.WEB}/panel")) }
        boton("Vendedor", true) { entrar(Uri.parse("${BuildConfig.WEB}/caja")) }

        val ajustes = Ajustes(this)
        val bien = ajustes.funciona(this)
        tarjeta(if (!ajustes.vinculado) Color.WHITE else if (bien) VERDE_SUAVE else ROJO_SUAVE) {
            texto("Lector de Yapes", 18f, TINTA, true, it)
            texto(
                when {
                    !ajustes.vinculado -> "Solo para el celular que recibe los Yapes."
                    bien -> "Funcionando en este celular."
                    else -> "Falta completar algo para que lea los Yapes."
                },
                15f, if (ajustes.vinculado && !bien) ROJO else TINTA, en = it,
            )
            boton(if (ajustes.vinculado) "Ver lector" else "Usar este celular como lector", false, it) { startActivity(Intent(this, Pantalla::class.java)) }
        }
    }

    private fun actualizar() {
        val e = Actualizacion.estado
        visto = e
        if (e is Actualizacion.Estado.Nada) return
        tarjeta(AZUL_SUAVE) {
            texto("Hay una versión nueva", 18f, TINTA, true, it)
            when (e) {
                is Actualizacion.Estado.Descargando -> texto("Descargando… ${e.porcentaje} %", 15f, TINTA, en = it)
                is Actualizacion.Estado.Instalando -> texto("Instalando… Si Android pregunta, toca Actualizar.", 15f, TINTA, en = it)
                is Actualizacion.Estado.Fallo -> texto("No se pudo actualizar. Revisa tu internet. En Samsung, apaga el Bloqueador automático e intenta otra vez.", 15f, ROJO, en = it)
                else -> texto("No pierdes tu sesión ni el lector vinculado.", 15f, TINTA, en = it)
            }
            if (e is Actualizacion.Estado.Disponible || e is Actualizacion.Estado.Fallo) boton("Actualizar", true, it) { instalar() }
        }
    }

    /** Android pide permitirlo una vez, porque la app no viene de una tienda. */
    private fun instalar() {
        if (packageManager.canRequestPackageInstalls()) Actualizacion.instalar(this)
        else startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
        pintar()
    }

    /** Sin este permiso no suena nada. Se pide una vez, antes de entrar. */
    private fun entrar(ruta: Uri) {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            pedida = ruta
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
        } else {
            abrir(ruta)
        }
    }

    override fun onRequestPermissionsResult(codigo: Int, permisos: Array<out String>, respuestas: IntArray) {
        super.onRequestPermissionsResult(codigo, permisos, respuestas)
        pedida?.let(::abrir)
        pedida = null
    }

    private fun abrir(ruta: Uri) {
        web?.destroy()
        // Chrome si está: ahí quedan la sesión y las notificaciones. Si no, el navegador que tenga.
        val conChrome = runCatching { packageManager.getApplicationInfo(CHROME, 0).enabled }.getOrDefault(false)
        web = (if (conChrome) TwaLauncher(this, CHROME) else TwaLauncher(this)).apply { launch(ruta) }
    }

    private companion object { const val CHROME = "com.android.chrome" }
}
