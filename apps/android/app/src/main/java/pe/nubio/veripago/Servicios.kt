package pe.nubio.veripago

import android.app.Notification
import android.app.job.JobParameters
import android.app.job.JobService
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/** Recibe todas las notificaciones, pero descarta al instante las que no son de Yape: no las guarda ni las envía. */
class LectorYape : NotificationListenerService() {
    override fun onListenerConnected() {
        conectado = true
        Motor.programarSenal(this)
        // Las que llegaron mientras el lector estaba apagado, por ejemplo al reiniciar. Nunca las anteriores a vincular.
        val desde = Ajustes(this).vinculadoEn
        runCatching { activeNotifications }.getOrNull()?.filter { it.postTime >= desde }?.forEach(::leer)
        Motor.enHilo(this) { Motor.enviarPendientes(this); Motor.senal(this) }
    }

    override fun onListenerDisconnected() {
        conectado = false
        requestRebind(ComponentName(this, LectorYape::class.java))
    }

    override fun onNotificationPosted(n: StatusBarNotification) = leer(n)

    private fun leer(n: StatusBarNotification) {
        if (!Reglas.esDeYape(n.packageName, BuildConfig.PAQUETE_PRUEBA) || !Ajustes(this).vinculado) return
        val aviso = n.notification
        // El resumen de un grupo repite lo que ya trae cada notificación.
        if (aviso.flags and Notification.FLAG_GROUP_SUMMARY != 0) return
        val extras = aviso.extras
        val titulo = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
        val texto = (extras.getCharSequence(Notification.EXTRA_TEXT) ?: extras.getCharSequence(Notification.EXTRA_BIG_TEXT))?.toString().orEmpty()
        val cuando = if (aviso.`when` > 0) aviso.`when` else n.postTime
        val estado = if (Reglas.pareceDinero(titulo, texto)) Cola.PENDIENTE else Cola.LOCAL
        Motor.enHilo(this) {
            if (Cola.de(this).guardar(n.key, Reglas.recortarTitulo(titulo), Reglas.recortarTexto(texto), cuando, estado)) Motor.enviarPendientes(this)
        }
    }

    companion object { @Volatile var conectado = false }
}

class Reintento : JobService() {
    override fun onStartJob(p: JobParameters): Boolean {
        Motor.enHilo(this) { jobFinished(p, !Motor.enviarPendientes(this)) }
        return true
    }
    override fun onStopJob(p: JobParameters) = true
}

class Reloj : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) = latir(c)
}

class Arranque : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) = latir(c)
}

private fun BroadcastReceiver.latir(c: Context) {
    if (!Ajustes(c).vinculado) return
    Motor.programarSenal(c)
    if (!LectorYape.conectado && Permisos.lee(c)) runCatching { NotificationListenerService.requestRebind(ComponentName(c, LectorYape::class.java)) }
    Actualizacion.avisarSiHay(c)
    val fin = goAsync()
    Motor.enHilo(c) { try { Motor.enviarPendientes(c); Motor.senal(c); Cola.de(c).limpiar() } finally { fin.finish() } }
}
