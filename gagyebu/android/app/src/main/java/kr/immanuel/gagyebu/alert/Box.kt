package kr.immanuel.gagyebu.alert

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/** 보낼 알림을 폰에 쌓아 두고 보낸다. 저장됐다는 답이 온 것만 지운다. */
class Box(private val c: Context) {
    private val dir = File(c.noBackupFilesDir, "box").apply { mkdirs() }
    val p = c.getSharedPreferences("gagyebu", Context.MODE_PRIVATE)
    val url get() = p.getString("url", "") ?: ""
    val key get() = p.getString("key", "") ?: ""
    val linked get() = url.isNotEmpty() && key.isNotEmpty() && !p.getBoolean("refused", false)
    val sent get() = p.getInt("n", 0)
    fun waiting() = dir.listFiles { f -> f.name.endsWith(".json") }?.size ?: 0

    /** 같은 알림이 여러 번 떠도(다시 그려져도) 한 번만 담는다. */
    fun put(app: String, at: Long, title: String, text: String): Boolean = synchronized(LOCK) {
        val id = MessageDigest.getInstance("SHA-256").digest("$app\n$at\n$title\n$text".toByteArray()).take(12).joinToString("") { "%02x".format(it) }
        val seen = (p.getString("seen", "") ?: "").split(' ').filter { it.isNotEmpty() }
        if (id in seen) return false
        val tmp = File(dir, "$id.tmp")
        tmp.writeText(JSONObject().put("app", app).put("at", at).put("title", Filter.mask(title)).put("text", Filter.mask(text)).toString())
        if (!tmp.renameTo(File(dir, "%013d-%s.json".format(at, id)))) return false
        p.edit().putString("seen", (seen + id).takeLast(300).joinToString(" ")).putLong("last", System.currentTimeMillis()).commit()
        true
    }

    /** 쌓인 것을 오래된 것부터 보낸다. 모두 보냈으면 true. */
    fun flush(): Boolean = synchronized(SENDING) {
        if (!linked) return waiting() == 0
        val files = (dir.listFiles { f -> f.name.endsWith(".json") } ?: emptyArray()).sortedBy { it.name }
        for (f in files) {
            val o = try { JSONObject(f.readText()) } catch (e: Exception) { f.renameTo(File(dir, f.name + ".bad")); continue }
            val r = post(Filter.packet(key, o.getString("app"), o.getLong("at"), o.getString("title"), o.getString("text")))
            when {
                r.contains("GAGYEBU NO") -> { p.edit().putBoolean("refused", true).commit(); return false }
                r.contains("GAGYEBU") -> { if (r.contains("GAGYEBU SKIP") && o.getString("app") == Filter.KBPAY) skip(o.getString("title") + "\n" + o.getString("text")); f.delete(); p.edit().putLong("sent", System.currentTimeMillis()).putInt("n", p.getInt("n", 0) + 1).commit() }
                else -> return false
            }
        }
        true
    }

    /** 서버가 읽지 못한 KB Pay 알림은 폰에만 다섯 개까지 남긴다. 번호와 이름은 이미 지운 글이다. */
    private fun skip(s: String) { val a = skips(); p.edit().putString("skips", JSONArray((listOf(s) + a).distinct().take(5)).toString()).commit() }
    fun skips(): List<String> = JSONArray(p.getString("skips", "[]")).let { a -> (0 until a.length()).map { a.getString(it) } }

    fun test(): Boolean = post(Filter.packet(key, "app", System.currentTimeMillis(), "", "연결 시험")).contains("GAGYEBU OK")

    private fun post(body: String): String {
        var h: HttpURLConnection? = null
        return try {
            h = URL(url).openConnection() as HttpURLConnection
            h.requestMethod = "POST"; h.connectTimeout = 20000; h.readTimeout = 60000; h.doOutput = true; h.instanceFollowRedirects = false
            h.setRequestProperty("Content-Type", "text/plain; charset=utf-8")
            h.outputStream.use { it.write(body.toByteArray()) }
            // Apps Script 는 일을 마친 뒤 답이 있는 곳으로 한 번 넘긴다. 답은 GET 으로 읽는다
            if (h.responseCode in 301..303) {
                val to = URL(URL(url), h.getHeaderField("Location") ?: return ""); h.disconnect()
                if (to.protocol != "https" && !BuildConfig.DEBUG) return ""
                h = to.openConnection() as HttpURLConnection; h.connectTimeout = 20000; h.readTimeout = 60000
            }
            if (h.responseCode != 200) "" else h.inputStream.use { it.readBytes().take(4000).toByteArray().toString(Charsets.UTF_8) }
        } catch (e: Exception) { "" } finally { h?.disconnect() }
    }

    companion object { private val LOCK = Any(); private val SENDING = Any() }
}
