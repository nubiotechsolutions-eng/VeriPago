import java.util.Properties

plugins { id("com.android.application") }

// La firma vive fuera del repositorio. Sin ella se puede compilar y probar, pero no entregar.
val firma = Properties().apply {
    val archivo = rootProject.file("../../../claves/veripago-android.properties")
    if (archivo.exists()) archivo.inputStream().use { load(it) }
}

android {
    namespace = "pe.nubio.veripago"
    compileSdk { version = release(37) }
    buildToolsVersion = "36.0.0"

    defaultConfig {
        applicationId = "pe.nubio.veripago"
        minSdk = 29
        targetSdk = 37
        // "codigo" permite simular una versión posterior al probar la actualización.
        versionCode = (findProperty("codigo") as String?)?.toInt() ?: 3
        versionName = "0.3.0"
        buildConfigField("String", "SERVIDOR", "\"https://veripago-amber.vercel.app\"")
        buildConfigField("String", "WEB", "\"https://veripago-amber.vercel.app\"")
        buildConfigField("String", "PAQUETE_PRUEBA", "\"\"")
    }
    signingConfigs {
        if (firma.isNotEmpty()) create("entrega") {
            storeFile = rootProject.file("../../../claves/${firma.getProperty("archivo")}")
            storePassword = firma.getProperty("clave")
            keyAlias = firma.getProperty("alias")
            keyPassword = firma.getProperty("clave")
        }
    }
    buildTypes {
        // Se instala al lado de la real. Acepta avisos simulados con adb y habla con un servidor de prueba.
        debug {
            applicationIdSuffix = ".prueba"
            buildConfigField("String", "SERVIDOR", "\"http://127.0.0.1:3299\"")
            buildConfigField("String", "PAQUETE_PRUEBA", "\"com.android.shell\"")
        }
        release { signingConfig = signingConfigs.findByName("entrega") }
    }
    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    lint { warningsAsErrors = false; abortOnError = true }
}

dependencies {
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.8.0")
    testImplementation("junit:junit:4.13.2")
}
