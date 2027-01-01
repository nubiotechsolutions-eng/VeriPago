package pe.nubio.veripago

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Notification
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/** Busca y descarga la versión nueva de la app. Android solo la instala encima si lleva nuestra misma firma. */
object Actualizacion {
    data class Nueva(val codigo: Int, val nombre: String)

    sealed interface Estado {
        data object Nada : Estado
        data class Disponible(val nueva: Nueva) : Estado
        data class Descargando(val porcentaje: Int) : Estado
        data object Instalando : Estado
        data class Fallo(val nueva: Nueva) : Estado
    }

    @Volatile var estado: Estado = Estado.Nada
        private set
    private var ultima: Nueva? = null
    private const val CANAL = "version_nueva"
    private const val MAXIMO = 80L * 1024 * 1024
    private const val CADA_MS = 24 * 3_600_000L
    // Aparte del lector: una descarga lenta no debe retrasar un pago.
    private val hilo = Executors.newSingleThreadExecutor()

    fun buscar(c: Context, alTerminar: () -> Unit = {}) = hilo.execute {
        if (estado is Estado.Nada || estado is Estado.Disponible || estado is Estado.Fallo) {
            runCatching { leer() }.getOrNull()?.let {
                ultima = it
                datos(c).edit().putInt("codigo", it.codigo).putString("nombre", it.nombre).apply()
                estado = if (it.codigo > BuildConfig.VERSION_CODE) Estado.Disponible(it) else Estado.Nada
            }
        }
        alTerminar()
    }

    private fun datos(c: Context) = c.getSharedPreferences("actualizacion", Context.MODE_PRIVATE)

    /** Lo que encontró la última búsqueda. Verdadero si hay una versión más nueva que esta. */
    fun recordar(c: Context): Boolean {
        if (estado is Estado.Descargando || estado is Estado.Instalando) return true
        val nueva = Nueva(datos(c).getInt("codigo", 0), datos(c).getString("nombre", null) ?: return false)
        if (nueva.codigo <= BuildConfig.VERSION_CODE) return false
        ultima = nueva
        estado = Estado.Disponible(nueva)
        return true
    }

    /** Una vez al día, para el celular lector: casi nunca se abre. */
    fun avisarSiHay(c: Context) {
        val datos = datos(c)
        if (System.currentTimeMillis() - datos.getLong("revisado", 0) < CADA_MS) return
        datos.edit().putLong("revisado", System.currentTimeMillis()).apply()
        buscar(c) {
            val nueva = (estado as? Estado.Disponible)?.nueva ?: return@buscar
            val gestor = c.getSystemService(NotificationManager::class.java)
            gestor.createNotificationChannel(NotificationChannel(CANAL, "Versión nueva", NotificationManager.IMPORTANCE_DEFAULT))
            val abrir = PendingIntent.getActivity(c, 2, Intent(c, Inicio::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE)
            gestor.notify(
                2, Notification.Builder(c, CANAL).setSmallIcon(R.drawable.aviso).setContentTitle("Hay una versión nueva de VeriPago")
                    .setContentText("Toca para actualizar a la ${nueva.nombre}.").setContentIntent(abrir).setAutoCancel(true).build(),
            )
        }
    }

    fun instalar(c: Context) {
        val nueva = ultima ?: return
        val app = c.applicationContext
        estado = Estado.Descargando(0)
        hilo.execute { runCatching { descargar(app) }.onFailure { estado = Estado.Fallo(nueva) } }
    }

    fun fallo() { estado = ultima?.let { Estado.Fallo(it) } ?: Estado.Nada }

    private fun leer(): Nueva = abrir("veripago.json").run {
        try { JSONObject(inputStream.bufferedReader().use { it.readText() }).let { Nueva(it.getInt("codigo"), it.getString("nombre")) } } finally { disconnect() }
    }

    private fun descargar(c: Context) {
        val instalador = c.packageManager.packageInstaller
        val pedido = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
            setAppPackageName(c.packageName)
            // Cuando la app ya se actualizó a sí misma una vez, Android puede dejar de preguntar.
            if (Build.VERSION.SDK_INT >= 31) setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        }
        val numero = instalador.createSession(pedido)
        try {
            instalador.openSession(numero).use { sesion ->
                val conexion = abrir("veripago.apk")
                try {
                    val total = conexion.contentLengthLong
                    check(total in 1..MAXIMO)
                    var leido = 0L
                    sesion.openWrite("veripago.apk", 0, total).use { salida ->
                        conexion.inputStream.use { entrada ->
                            val parte = ByteArray(64 * 1024)
                            while (true) {
                                val n = entrada.read(parte)
                                if (n < 0) break
                                salida.write(parte, 0, n)
                                leido += n
                                estado = Estado.Descargando((leido * 100 / total).toInt())
                            }
                        }
                        sesion.fsync(salida)
                    }
                    check(leido == total) { "Descarga incompleta" }
                } finally {
                    conexion.disconnect()
                }
                estado = Estado.Instalando
                // Android completa este aviso con el resultado: por eso debe poder modificarse.
                val mutable = if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
                sesion.commit(PendingIntent.getBroadcast(c, 3, Intent(c, Instalacion::class.java), mutable or PendingIntent.FLAG_UPDATE_CURRENT).intentSender)
            }
        } catch (e: Exception) {
            runCatching { instalador.abandonSession(numero) }
            throw e
        }
    }

    private fun abrir(archivo: String) = (URL("${BuildConfig.SERVIDOR}/$archivo").openConnection() as HttpURLConnection).apply {
        connectTimeout = 15_000
        readTimeout = 30_000
        instanceFollowRedirects = false
        useCaches = false
        check(responseCode == 200)
    }
}

/** Resultado de instalar. Si sale bien, Android cierra la app y la reemplaza. */
class Instalacion : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        when (i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
            PackageInstaller.STATUS_SUCCESS -> Unit
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                @Suppress("DEPRECATION")
                val pregunta = if (Build.VERSION.SDK_INT >= 33) i.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java) else i.getParcelableExtra(Intent.EXTRA_INTENT)
                runCatching { c.startActivity(pregunta!!.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.onFailure { Actualizacion.fallo() }
            }
            else -> Actualizacion.fallo()
        }
    }
}
