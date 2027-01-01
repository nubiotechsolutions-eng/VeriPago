package pe.nubio.veripago

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import java.util.UUID

data class Aviso(val id: Long, val evento: String, val titulo: String, val texto: String, val cuando: Long, val estado: String)

/** Lo leído queda guardado antes de enviarlo: sin internet o si el celular se apaga, no se pierde. */
class Cola private constructor(contexto: Context) : SQLiteOpenHelper(contexto, "cola.db", null, 1) {
    override fun onCreate(bd: SQLiteDatabase) {
        bd.execSQL(
            """create table avisos (id integer primary key autoincrement, evento text not null, huella text not null unique,
               clave text not null, titulo text not null, texto text not null, cuando integer not null, estado text not null)""",
        )
        bd.execSQL("create index avisos_estado on avisos (estado, id)")
    }

    override fun onUpgrade(bd: SQLiteDatabase, antes: Int, ahora: Int) = Unit

    /** Devuelve falso si ya se había leído. El evento se crea una sola vez y se repite en cada reintento. */
    fun guardar(clave: String, titulo: String, texto: String, cuando: Long, estado: String): Boolean {
        val bd = writableDatabase
        val repetido = bd.rawQuery("select cuando from avisos where clave = ? and titulo = ? and texto = ?", arrayOf(clave, titulo, texto))
            .use { c -> generateSequence { if (c.moveToNext()) c.getLong(0) else null }.any { Reglas.esRepeticion(it, cuando) } }
        if (repetido) return false
        val fila = ContentValues().apply {
            put("evento", UUID.randomUUID().toString())
            put("huella", Reglas.huella(clave, cuando, titulo, texto))
            put("clave", clave); put("titulo", titulo); put("texto", texto); put("cuando", cuando); put("estado", estado)
        }
        return bd.insertWithOnConflict("avisos", null, fila, SQLiteDatabase.CONFLICT_IGNORE) != -1L
    }

    fun pendientes(): List<Aviso> = leer("select * from avisos where estado = '$PENDIENTE' order by id")
    fun ultimos(): List<Aviso> = leer("select * from avisos order by id desc limit 20")

    fun marcar(id: Long, estado: String) {
        writableDatabase.update("avisos", ContentValues().apply { put("estado", estado) }, "id = ?", arrayOf("$id"))
    }

    /** Los nombres de quienes pagan no se quedan en el celular. Lo que falta enviar no se borra. */
    fun limpiar() {
        val limite = System.currentTimeMillis() - 7 * 24 * 3_600_000L
        writableDatabase.delete("avisos", "estado <> ? and cuando < ?", arrayOf(PENDIENTE, "$limite"))
    }

    private fun leer(sql: String): List<Aviso> = readableDatabase.rawQuery(sql, null).use { c ->
        fun Cursor.t(n: String) = getString(getColumnIndexOrThrow(n))
        fun Cursor.n(n: String) = getLong(getColumnIndexOrThrow(n))
        buildList { while (c.moveToNext()) add(Aviso(c.n("id"), c.t("evento"), c.t("titulo"), c.t("texto"), c.n("cuando"), c.t("estado"))) }
    }

    companion object {
        const val PENDIENTE = "pendiente"
        const val LOCAL = "local"
        const val RECHAZADO = "rechazado"
        @Volatile private var unica: Cola? = null
        fun de(c: Context): Cola = unica ?: synchronized(this) { unica ?: Cola(c.applicationContext).also { unica = it } }
    }
}
