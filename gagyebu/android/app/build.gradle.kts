plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val vc = (project.findProperty("versionCode") as String?)?.toIntOrNull() ?: 1

android {
    namespace = "kr.immanuel.gagyebu.alert"
    compileSdk = 35

    defaultConfig {
        applicationId = "kr.immanuel.gagyebu.alert"
        minSdk = 27
        targetSdk = 34
        versionCode = vc
        versionName = "2.0.$vc"
    }
    buildTypes {
        // 가상 폰 시험에서는 컴퓨터에 띄운 가짜 가계부를 연다
        debug { buildConfigField("String", "HOME", "\"http://127.0.0.1:5600/gagyebu/\"") }
        release { isMinifyEnabled = false; buildConfigField("String", "HOME", "\"https://immanueladmin1985-dev.github.io/my-apps/gagyebu/\"") }
    }
    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies { testImplementation("junit:junit:4.13.2") }
