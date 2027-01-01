package pe.nubio.veripago

import android.app.AlarmManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobScheduler
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.BatteryManager
import android.os.Build
import android.os.PowerManager
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.Instant
import java.util.concurrent.Executors

/** Envía lo guardado y la señal. Todo pasa por un solo hilo: un aviso nunca se envía dos veces a la vez. */
object Motor {
    private const val CADA_MS = 5 * 60_000L
    private const val ESPERA_MS = 10_000
    private val hilo = Executors.newSingleThreadExecutor()

    fun enHilo(contexto: Context, tarea: () -> Unit) {
        val seguro = contexto.getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "veripago:envio")
        seguro.acquire(60_000)
        hilo.execute { try { tarea() } catch (_: Exception) { } finally { if (seguro.isHeld) seguro.release() } }
    }

    /** Devuelve verdadero si no quedó nada por enviar. Debe llamarse desde `enHilo`. */
    fun enviarPendientes(contexto: Context): Boolean {
        val ajustes = Ajustes(contexto)
        val credencial = ajustes.credencial()
        if (credencial == null || ajustes.revocado) return true
        val cola = Cola.de(contexto)
        for (a in cola.pendientes()) {
            val cuerpo = JSONObject().put("eventoId", a.evento).put("origen", "yape").put("titulo", a.titulo).put("texto", a.texto)
                .put("notificadoEn", Instant.ofEpochMilli(a.cuando).toString()).put("versionApp", BuildConfig.VERSION_NAME)
            val (http, estado) = llamar("avisos", credencial, cuerpo)
            when (Reglas.destino(http)) {
                Reglas.Destino.ENTREGADO -> { cola.marcar(a.id, estado); ajustes.ultimaSenal = System.currentTimeMillis() }
                Reglas.Destino.RECHAZADO -> cola.marcar(a.id, Cola.RECHAZADO)
                Reglas.Destino.DESVINCULADO -> { ajustes.revocado = true; return true }
                Reglas.Destino.REINTENTAR -> { programarReintento(contexto); return false }
            }
        }
        return true
    }

    /** Devuelve el código HTTP, o 0 sin conexión. Debe llamarse desde `enHilo`. */
    fun senal(contexto: Context, credencial: String? = null): Int {
        val ajustes = Ajustes(contexto)
        if (credencial == null && ajustes.revocado) return 401
        val usada = credencial ?: ajustes.credencial() ?: return 401
        val bateria = contexto.getSystemService(BatteryManager::class.java).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
        val cuerpo = JSONObject().put("versionApp", BuildConfig.VERSION_NAME).put("permisoNotificaciones", Permisos.lee(contexto))
        if (bateria in 0..100) cuerpo.put("bateria", bateria)
        val http = llamar("senal", usada, cuerpo).first
        if (http in 200..299) ajustes.ultimaSenal = System.currentTimeMillis()
        if (http == 401 && credencial == null) ajustes.revocado = true
        return http
    }

    /** La siguiente señal. Con la batería sin restricciones Android permite la hora exacta; si no, la acerca. */
    fun programarSenal(contexto: Context) {
        val alarmas = contexto.getSystemService(AlarmManager::class.java)
        val aviso = PendingIntent.getBroadcast(contexto, 1, Intent(contexto, Reloj::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val hora = System.currentTimeMillis() + CADA_MS
        val exacta = Build.VERSION.SDK_INT < 31 || alarmas.canScheduleExactAlarms()
        try {
            if (exacta) alarmas.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, hora, aviso)
            else alarmas.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, hora, aviso)
        } catch (_: SecurityException) {
            alarmas.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, hora, aviso)
        }
    }

    /** Android lo ejecuta cuando vuelve internet, aunque la app esté cerrada. */
    private fun programarReintento(contexto: Context) {
        val trabajos = contexto.getSystemService(JobScheduler::class.java)
        if (trabajos.getPendingJob(1) != null) return
        trabajos.schedule(
            JobInfo.Builder(1, ComponentName(contexto, Reintento::class.java)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setBackoffCriteria(10_000, JobInfo.BACKOFF_POLICY_EXPONENTIAL).setPersisted(true).build(),
        )
    }

    private fun llamar(ruta: String, credencial: String, cuerpo: JSONObject): Pair<Int, String> {
        var conexion: HttpURLConnection? = null
        return try {
            conexion = (URL("${BuildConfig.SERVIDOR}/api/v1/$ruta").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                connectTimeout = ESPERA_MS
                readTimeout = ESPERA_MS
                // Una redirección llevaría la credencial a otra dirección.
                instanceFollowRedirects = false
                doOutput = true
                setRequestProperty("Authorization", "Bearer $credencial")
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
            }
            conexion.outputStream.use { it.write(cuerpo.toString().toByteArray()) }
            val http = conexion.responseCode
            val texto = if (http in 200..299) conexion.inputStream.bufferedReader().use { it.readText() } else ""
            // Un portal de wifi puede responder 200 con su propia página: eso no es una entrega.
            val estado = if (texto.isEmpty()) "" else runCatching { JSONObject(texto).getString("estado") }.getOrNull()
            if (estado == null) 0 to "" else http to estado
        } catch (_: Exception) {
            0 to ""
        } finally {
            conexion?.disconnect()
        }
    }
}
