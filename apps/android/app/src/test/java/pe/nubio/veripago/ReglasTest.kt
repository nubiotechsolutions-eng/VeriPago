package pe.nubio.veripago

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ReglasTest {
    private val pago = "Persona Eje* te envió un pago por S/ 1. El cód. de seguridad es: 000"

    @Test fun soloLeeYape() {
        assertTrue(Reglas.esDeYape(Reglas.YAPE, ""))
        assertFalse(Reglas.esDeYape("com.whatsapp", ""))
        assertFalse(Reglas.esDeYape("", ""))
        assertFalse(Reglas.esDeYape("com.android.shell", ""))
    }

    @Test fun anteLaDudaEnvia() {
        assertTrue(Reglas.pareceDinero("Confirmación de Pago", pago))
        assertTrue("el título basta si cambia el texto", Reglas.pareceDinero("Confirmación de Pago", ""))
        assertTrue("tilde descompuesta", Reglas.pareceDinero("Confirmacio\u0301n de  Pago", ""))
        assertTrue(Reglas.pareceDinero("Otro", "recibiste s/ 5"))
        assertFalse(Reglas.pareceDinero("Novedades", "Actualiza la aplicación"))
    }

    @Test fun laHuellaDistingueNotificaciones() {
        val h = Reglas.huella("k", 1, "t", pago)
        assertEquals(h, Reglas.huella("k", 1, "t", pago))
        assertNotEquals(h, Reglas.huella("k", 2, "t", pago))
        assertNotEquals(h, Reglas.huella("k", 1, "t", "$pago "))
        assertEquals(64, h.length)
    }

    @Test fun repeticionSoloEnSegundos() {
        assertTrue(Reglas.esRepeticion(1_000, 3_000))
        assertFalse(Reglas.esRepeticion(1_000, 61_000))
    }

    @Test fun aceptaLoQueCopiaElPanel() {
        val c = "aB3_-".repeat(8) + "xyz"
        for (p in listOf(c, "Bearer $c", "  bearer $c\n", "Authorization: Bearer $c")) assertEquals(c, Reglas.leerCredencial(p))
        for (p in listOf("", "Bearer", c.dropLast(1), "${c}x", "https://veripago/$c")) assertNull(p, Reglas.leerCredencial(p))
    }

    @Test fun soloHablaLaDelVendedor() {
        assertTrue(Reglas.llevaVoz("Pago recibido"))
        for (t in listOf(null, "", "Nuevo Yape: S/ 1.00")) assertFalse(Reglas.llevaVoz(t))
    }

    @Test fun queHacerConCadaRespuesta() {
        for (h in listOf(200, 202)) assertEquals(Reglas.Destino.ENTREGADO, Reglas.destino(h))
        for (h in listOf(0, 302, 404, 408, 429, 500, 503)) assertEquals("$h", Reglas.Destino.REINTENTAR, Reglas.destino(h))
        assertEquals(Reglas.Destino.RECHAZADO, Reglas.destino(400))
        assertEquals(Reglas.Destino.DESVINCULADO, Reglas.destino(401))
    }
}
