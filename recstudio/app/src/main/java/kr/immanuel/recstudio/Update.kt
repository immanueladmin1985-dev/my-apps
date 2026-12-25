package kr.immanuel.recstudio

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.Settings
import androidx.core.content.FileProvider
import androidx.core.content.pm.PackageInfoCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/** 새 버전 확인, 받기, 설치 화면으로 넘기기. 설치할지는 늘 폰이 다시 묻는다. */
class Update(private val act: Activity) {
    private val box = File(act.filesDir, "update")
    private val prefs get() = act.getSharedPreferences("app", Activity.MODE_PRIVATE)
    /** 시험용 앱에서만 다른 자리를 볼 수 있다 */
    private val base get() = (if (BuildConfig.DEBUG) prefs.getString("updateBase", null) else null) ?: BASE
    @Volatile private var stop = false
    @Volatile private var ready: File? = null

    /** 이미 설치된 버전이나 받다 만 파일을 치운다 */
    fun sweep() { box.listFiles()?.forEach { if ((NAME.matchEntire(it.name)?.groupValues?.get(1)?.toLongOrNull() ?: 0) <= BuildConfig.VERSION_CODE) it.delete() } }

    private fun open(path: String): HttpURLConnection {
        val c = URL(base + path).openConnection() as HttpURLConnection
        c.connectTimeout = 8000; c.readTimeout = 15000; c.useCaches = false; c.setRequestProperty("User-Agent", "recstudio/" + BuildConfig.VERSION_NAME)
        if (c.responseCode != 200) { c.disconnect(); throw IOException("HTTP ${c.responseCode}") }
        return c
    }

    /** 새 버전이 있으면 {code, name, size, notes}, 없으면 null */
    fun look(): JSONObject? {
        val c = open("version.json")
        val j = try { JSONObject(c.inputStream.use { String(it.readNBytesUpTo(65536)) }) } finally { c.disconnect() }
        if (j.getLong("code") <= BuildConfig.VERSION_CODE) return null
        return JSONObject().put("code", j.getLong("code")).put("name", j.getString("name")).put("size", j.getLong("size")).put("sha256", j.getString("sha256")).put("notes", j.optJSONArray("notes") ?: JSONArray())
    }

    fun cancel() { stop = true }

    /** 받아서 확인까지 마친 파일만 남긴다 */
    fun fetch(v: JSONObject, step: (Int) -> Unit) {
        stop = false; ready = null
        val code = v.getLong("code"); val size = v.getLong("size"); val out = File(box.apply { mkdirs() }, "recstudio-$code.apk")
        if (out.exists() && sha(out) == v.getString("sha256")) { verify(out, code); ready = out; return }
        check(size in 1..MAX) { "설치 파일의 크기가 이상합니다" }
        check(act.filesDir.usableSpace > size * 3) { "폰에 남은 공간이 부족합니다" }
        val tmp = File(box, "recstudio-$code.apk.tmp")
        try {
            val c = open("recstudio-$code.apk")
            try {
                c.inputStream.use { i -> tmp.outputStream().use { o ->
                    val b = ByteArray(65536); var t = 0L; var p = -1
                    while (true) {
                        if (stop) error("cancel")
                        val r = i.read(b); if (r < 0) break
                        t += r; check(t <= size) { BROKEN }; o.write(b, 0, r)
                        val q = (t * 100 / size).toInt(); if (q != p) { p = q; step(q) }
                    }
                } }
            } finally { c.disconnect() }
            check(tmp.length() == size && sha(tmp) == v.getString("sha256")) { BROKEN }
            verify(tmp, code)
            out.delete(); check(tmp.renameTo(out)) { "폰에 저장하지 못했습니다" }
            ready = out
        } finally { tmp.delete() }
    }

    /** 이 앱의 더 새로운 버전이고 만든 사람의 서명이 같은지 본다 */
    private fun verify(f: File, code: Long) {
        val pm = act.packageManager
        @Suppress("DEPRECATION") val flags = PackageManager.GET_SIGNING_CERTIFICATES or PackageManager.GET_SIGNATURES
        @Suppress("DEPRECATION") val a = pm.getPackageArchiveInfo(f.path, flags)
        @Suppress("DEPRECATION") val me = pm.getPackageInfo(act.packageName, flags)
        val same = a != null && a.packageName == act.packageName && PackageInfoCompat.getLongVersionCode(a) == code && code > BuildConfig.VERSION_CODE
        val k = certs(a)
        if (!same || k.isEmpty() || k != certs(me)) { f.delete(); error("우리 녹음실 설치 파일이 아니어서 설치하지 않았습니다") }
    }
    @Suppress("DEPRECATION")
    private fun certs(p: PackageInfo?): Set<String> {
        val s = p?.signingInfo?.apkContentsSigners?.takeIf { it.isNotEmpty() } ?: p?.signatures ?: return emptySet()
        return s.map { hex(MessageDigest.getInstance("SHA-256").digest(it.toByteArray())) }.toSet()
    }

    fun allowed() = act.packageManager.canRequestPackageInstalls()
    fun askAllow() = act.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.fromParts("package", act.packageName, null)))
    fun install() {
        val f = checkNotNull(ready) { "먼저 받아야 합니다" }
        val u = FileProvider.getUriForFile(act, act.packageName + ".files", f)
        act.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
    }

    private fun sha(f: File): String {
        val d = MessageDigest.getInstance("SHA-256"); val b = ByteArray(65536)
        f.inputStream().use { while (true) { val r = it.read(b); if (r < 0) break; d.update(b, 0, r) } }
        return hex(d.digest())
    }
    private fun hex(b: ByteArray) = b.joinToString("") { "%02x".format(it) }
    private fun java.io.InputStream.readNBytesUpTo(n: Int): ByteArray {
        val o = java.io.ByteArrayOutputStream(); val b = ByteArray(8192)
        while (o.size() < n) { val r = read(b, 0, minOf(b.size, n - o.size())); if (r < 0) break; o.write(b, 0, r) }
        return o.toByteArray()
    }

    companion object {
        const val BASE = "https://raw.githubusercontent.com/immanueladmin1985-dev/my-apps/recstudio-release/"
        private const val MAX = 200_000_000L
        private const val BROKEN = "파일이 온전하지 않습니다. 다시 받아 주세요"
        private val NAME = Regex("recstudio-(\\d+)\\.apk")
    }
}
