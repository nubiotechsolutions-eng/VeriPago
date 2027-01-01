package pe.nubio.veripago

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** La credencial se guarda cifrada con una llave que no sale del celular (Android Keystore). */
class Ajustes(contexto: Context) {
    private val datos = contexto.applicationContext.getSharedPreferences("ajustes", Context.MODE_PRIVATE)

    val vinculado get() = datos.contains("credencial")
    val vinculadoEn get() = datos.getLong("vinculado_en", 0)
    var ultimaSenal: Long
        get() = datos.getLong("senal", 0)
        set(v) = datos.edit().putLong("senal", v).apply()
    /** El panel la cambió o quitó el celular: no se insiste hasta vincular otra vez. */
    var revocado: Boolean
        get() = datos.getBoolean("revocado", false)
        set(v) = datos.edit().putBoolean("revocado", v).apply()

    fun funciona(c: Context) = vinculado && !revocado && Permisos.lee(c) && Permisos.sinRestricciones(c) && conectado
    val conectado get() = System.currentTimeMillis() - ultimaSenal < 12 * 60_000

    fun vincular(credencial: String) {
        val cifrador = Cipher.getInstance(FORMA).apply { init(Cipher.ENCRYPT_MODE, llave()) }
        val sellado = cifrador.iv + cifrador.doFinal(credencial.toByteArray())
        datos.edit().putString("credencial", Base64.encodeToString(sellado, Base64.NO_WRAP))
            .putLong("vinculado_en", if (vinculado) vinculadoEn else System.currentTimeMillis())
            .putBoolean("revocado", false).commit()
    }

    fun credencial(): String? = datos.getString("credencial", null)?.let {
        runCatching {
            val b = Base64.decode(it, Base64.NO_WRAP)
            val c = Cipher.getInstance(FORMA).apply { init(Cipher.DECRYPT_MODE, llave(), GCMParameterSpec(128, b, 0, 12)) }
            String(c.doFinal(b, 12, b.size - 12))
        }.getOrNull()
    }

    private fun llave(): SecretKey {
        val almacen = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (almacen.getKey(ALIAS, null) as? SecretKey)?.let { return it }
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").run {
            init(
                KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build(),
            )
            generateKey()
        }
    }

    private companion object {
        const val ALIAS = "lector"
        const val FORMA = "AES/GCM/NoPadding"
    }
}
