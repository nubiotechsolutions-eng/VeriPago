package pe.nubio.veripago

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ContentResolver
import android.content.Context
import android.media.AudioAttributes
import android.net.Uri
import com.google.androidbrowserhelper.trusted.DelegationService

/** La notificación del vendedor suena diciendo "Pago recibido": Android la reproduce aunque la app esté cerrada. */
object Voz {
    const val CANAL = "pago_recibido_voz"

    fun preparar(c: Context) {
        val sonido = Uri.parse("${ContentResolver.SCHEME_ANDROID_RESOURCE}://${c.packageName}/${R.raw.pago_recibido}")
        val canal = NotificationChannel(CANAL, "Pago recibido, con voz", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "Avisa al vendedor que llegó un pago"
            setSound(sonido, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
            enableVibration(true)
            vibrationPattern = longArrayOf(0, 200, 100, 200)
        }
        c.getSystemService(NotificationManager::class.java).createNotificationChannel(canal)
    }
}

/** El navegador entrega aquí las notificaciones de VeriPago. La del administrador, con el monto, conserva el tono normal. */
class Notificaciones : DelegationService() {
    override fun onCreate() { super.onCreate(); Voz.preparar(this) }

    override fun onNotifyNotificationWithChannel(etiqueta: String, id: Int, aviso: Notification, canal: String): Boolean {
        val titulo = aviso.extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()
        if (!Reglas.llevaVoz(titulo)) return super.onNotifyNotificationWithChannel(etiqueta, id, aviso, canal)
        val gestor = getSystemService(NotificationManager::class.java)
        if (!gestor.areNotificationsEnabled()) return false
        gestor.notify(etiqueta, id, Notification.Builder.recoverBuilder(this, aviso).setChannelId(Voz.CANAL).build())
        return true
    }
}
