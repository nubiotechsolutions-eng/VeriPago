package pe.nubio.veripago

import android.app.Activity
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowInsets
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/** Lo que comparten las pantallas propias de la app. */
abstract class PantallaBase : Activity() {
    protected lateinit var lista: LinearLayout

    protected fun preparar() {
        lista = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(20), dp(20), dp(32)) }
        val marco = ScrollView(this).apply { addView(lista); clipToPadding = false }
        marco.setOnApplyWindowInsetsListener { v, i ->
            if (Build.VERSION.SDK_INT >= 30) {
                val b = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime())
                v.setPadding(b.left, b.top, b.right, b.bottom)
            } else {
                @Suppress("DEPRECATION")
                v.setPadding(i.systemWindowInsetLeft, i.systemWindowInsetTop, i.systemWindowInsetRight, i.systemWindowInsetBottom)
            }
            i
        }
        setContentView(marco)
    }

    protected fun tarjeta(fondo: Int, llenar: (LinearLayout) -> Unit) {
        val caja = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(12), dp(16), dp(14))
            background = GradientDrawable().apply { setColor(fondo); cornerRadius = dp(14).toFloat(); setStroke(dp(1), BORDE) }
        }
        llenar(caja)
        lista.addView(caja, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(12) })
    }

    protected fun texto(t: String, tam: Float, color: Int, negrita: Boolean = false, en: LinearLayout = lista) = TextView(this).apply {
        text = t; textSize = tam; setTextColor(color); setPadding(0, dp(4), 0, 0)
        if (negrita) typeface = Typeface.DEFAULT_BOLD
        en.addView(this)
    }

    protected fun boton(t: String, lleno: Boolean, en: LinearLayout = lista, alTocar: (Button) -> Unit) = Button(this).apply {
        text = t; isAllCaps = false; textSize = 16f; stateListAnimator = null
        setTextColor(if (lleno) Color.WHITE else AZUL)
        background = GradientDrawable().apply { setColor(if (lleno) AZUL else Color.TRANSPARENT); cornerRadius = dp(10).toFloat(); if (!lleno) setStroke(dp(1), AZUL) }
        setOnClickListener { alTocar(this) }
        en.addView(this, LinearLayout.LayoutParams(MATCH_PARENT, dp(50)).apply { topMargin = dp(10) })
    }

    protected fun dp(n: Int) = (n * resources.displayMetrics.density).toInt()

    protected companion object {
        val TINTA = Color.parseColor("#0F1B3D"); val GRIS = Color.parseColor("#475569"); val AZUL = Color.parseColor("#1A55D6"); val AZUL_SUAVE = Color.parseColor("#EAF2FE")
        val VERDE = Color.parseColor("#0B7A45"); val VERDE_SUAVE = Color.parseColor("#DCFAEA"); val BORDE = Color.parseColor("#D5DEEE")
        val ROJO = Color.parseColor("#9F1D1D"); val ROJO_SUAVE = Color.parseColor("#FDECEC")
    }
}
