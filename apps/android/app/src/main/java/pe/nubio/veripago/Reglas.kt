package pe.nubio.veripago

import java.security.MessageDigest
import java.text.Normalizer

/** Decisiones sin Android de por medio, para poder probarlas. */
object Reglas {
    const val YAPE = "com.bcp.innovacxion.yapeapp"
    private const val TITULO_PAGO = "Confirmación de Pago"
    private const val MAX_TITULO = 200
    private const val MAX_TEXTO = 1000
    private const val REPETIDO_MS = 10_000L
    private val CREDENCIAL = Regex("[A-Za-z0-9_-]{43}")

    fun esDeYape(paquete: String, prueba: String) = paquete == YAPE || (prueba.isNotEmpty() && paquete == prueba)

    /** Misma regla que el servidor. Ante la duda se envía: es peor perder un pago que revisar una promoción. */
    fun pareceDinero(titulo: String, texto: String): Boolean =
        normalizar(titulo) == TITULO_PAGO || "$titulo $texto".contains("S/", ignoreCase = true)

    fun recortarTitulo(t: String) = t.take(MAX_TITULO)
    fun recortarTexto(t: String) = t.take(MAX_TEXTO)

    /** Android puede publicar otra vez la misma notificación: se reconoce por su clave, su hora y su contenido. */
    fun huella(clave: String, cuando: Long, titulo: String, texto: String): String =
        MessageDigest.getInstance("SHA-256").digest("$clave\n$cuando\n$titulo\n$texto".toByteArray())
            .joinToString("") { "%02x".format(it) }

    /** Mismo texto, con el mismo código, a los pocos segundos: es la misma notificación publicada con otra hora. */
    fun esRepeticion(anterior: Long, actual: Long) = kotlin.math.abs(actual - anterior) < REPETIDO_MS

    /** Acepta la credencial sola o el encabezado completo que muestra el panel. Nulo si no tiene la forma esperada. */
    fun leerCredencial(pegado: String): String? =
        pegado.trim().removePrefix("Authorization:").trim().replace(Regex("^Bearer\\s+", RegexOption.IGNORE_CASE), "")
            .takeIf { CREDENCIAL.matches(it) }

    /** Título que manda la web al vendedor. */
    fun llevaVoz(titulo: String?) = titulo == "Pago recibido"

    enum class Destino { ENTREGADO, REINTENTAR, RECHAZADO, DESVINCULADO }

    fun destino(http: Int): Destino = when (http) {
        in 200..299 -> Destino.ENTREGADO
        401 -> Destino.DESVINCULADO
        400, 413, 422 -> Destino.RECHAZADO
        else -> Destino.REINTENTAR
    }

    private fun normalizar(t: String) = Normalizer.normalize(t, Normalizer.Form.NFC).replace(Regex("\\s+"), " ").trim()
}
