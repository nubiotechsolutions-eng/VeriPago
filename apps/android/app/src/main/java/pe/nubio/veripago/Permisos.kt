package pe.nubio.veripago

import android.annotation.SuppressLint
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings

object Permisos {
    private fun lector(c: Context) = ComponentName(c, LectorYape::class.java)

    fun lee(c: Context) = c.getSystemService(NotificationManager::class.java).isNotificationListenerAccessGranted(lector(c))
    fun sinRestricciones(c: Context) = c.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(c.packageName)

    fun pedirLectura(c: Context): Intent = if (Build.VERSION.SDK_INT >= 30) {
        Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, lector(c).flattenToString())
    } else {
        Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
    }

    // Leer avisos todo el día es justo para lo que existe esta excepción. No se publica en Play Store.
    @SuppressLint("BatteryLife")
    fun pedirBateria(c: Context) = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:${c.packageName}"))
    fun ficha(c: Context) = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${c.packageName}"))
}
