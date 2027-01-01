package pe.nubio.veripago

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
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

    override fun onResume() { super.onResume(); pintar() }
    override fun onDestroy() { web?.destroy(); super.onDestroy() }

    private fun pintar() {
        lista.removeAllViews()
        texto("VeriPago", 28f, TINTA, true)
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
