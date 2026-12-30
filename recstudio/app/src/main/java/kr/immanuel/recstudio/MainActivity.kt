package kr.immanuel.recstudio

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ClipData
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.Base64
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.concurrent.Executors

/** 화면은 assets/web (웹), 소리는 Native(C++). 둘 사이를 RecNative 다리로 잇는다. */
class MainActivity : Activity() {
    internal lateinit var web: WebView
    internal lateinit var songs: Songs
    internal lateinit var update: Update
    private val main = Handler(Looper.getMainLooper())
    private val work = Executors.newSingleThreadExecutor()
    private var waiting: Pair<String, String>? = null
    private var permCb: String? = null
    private var focus: AudioFocusRequest? = null
    private val am by lazy { getSystemService(AudioManager::class.java) }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        songs = Songs(this); update = Update(this)
        work.execute { runCatching { songs.sweep() }; runCatching { update.sweep() }; cacheDir.listFiles()?.forEach { it.deleteRecursively() } }
        copyIr()
        web = WebView(this)
        web.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; textZoom = 100; allowFileAccess = true; mediaPlaybackRequiresUserGesture = false }
        web.isVerticalScrollBarEnabled = false
        web.overScrollMode = WebView.OVER_SCROLL_NEVER
        web.webViewClient = object : WebViewClient() {
            // 앱 안의 화면만 연다
            override fun shouldOverrideUrlLoading(v: WebView, r: android.webkit.WebResourceRequest) = !r.url.toString().startsWith("file:///android_asset/web/")
        }
        web.setBackgroundColor(0xFF2B343C.toInt())
        web.addJavascriptInterface(Bridge(), "RecNative")
        web.loadUrl("file:///android_asset/web/index.html")
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true)
        setContentView(web)
        // 화면 가장자리에서 소리 조각 끝을 끌 때 '뒤로 가기'로 먹히지 않게 트랙이 있는 높이를 비워 둔다 (200dp 까지만 된다)
        web.addOnLayoutChangeListener { v, l, _, r, _, _, _, _, _ ->
            val d = resources.displayMetrics.density; val w = (32 * d).toInt(); val y = (92 * d).toInt(); val b = y + (200 * d).toInt()
            v.systemGestureExclusionRects = listOf(android.graphics.Rect(0, y, w, b), android.graphics.Rect(r - l - w, y, r - l, b))
        }
        am.registerAudioDeviceCallback(object : android.media.AudioDeviceCallback() {
            override fun onAudioDevicesAdded(d: Array<out AudioDeviceInfo>?) = js("window.onRoute && onRoute()")
            override fun onAudioDevicesRemoved(d: Array<out AudioDeviceInfo>?) = js("window.onRoute && onRoute()")
        }, main)
    }

    /** 앱에 든 울림 파일을 소리 엔진이 읽을 수 있는 자리로 옮긴다. 새 버전에서 한 번만 */
    private fun copyIr() {
        val p = getSharedPreferences("app", MODE_PRIVATE)
        val all = assets.list("ir").orEmpty().filter { it.endsWith(".wav") }
        if (p.getInt("ir", 0) == BuildConfig.VERSION_CODE && all.all { File(songs.ir, it).exists() }) return
        for (n in all) { val t = File(songs.ir, "$n.tmp"); assets.open("ir/$n").use { i -> t.outputStream().use { i.copyTo(it) } }; t.renameTo(File(songs.ir, n)) }
        p.edit().putInt("ir", BuildConfig.VERSION_CODE).apply()
    }

    override fun onResume() { super.onResume(); js("window.onShow && onShow()") }
    override fun onStop() { js("window.onHide && onHide()"); super.onStop() }

    override fun onDestroy() {
        // 돌리기 등으로 화면만 새로 만들어질 때는 configChanges 로 막아 두었으므로, 여기는 정말 닫힐 때만 온다
        runCatching { Native.stopRec() }; Native.close(); RecService.end(this); dropFocus()
        super.onDestroy()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        web.evaluateJavascript("window.goBack ? goBack() : false") { r -> if (r != "true") moveTaskToBack(true) }
    }

    private fun js(code: String) { main.post { runCatching { web.evaluateJavascript(code, null) } } }

    private fun done(cb: String, ok: Boolean, data: Any?) {
        val v = when (data) { null, Unit -> "null"; is JSONObject, is JSONArray, is Boolean, is Number -> data.toString(); else -> JSONObject.quote(data.toString()) }
        js("window.natCb && natCb(${JSONObject.quote(cb)}, $ok, $v)")
    }
    private fun async(cb: String, task: () -> Any?) = work.execute {
        try { done(cb, true, task()) } catch (e: Throwable) { android.util.Log.e("recstudio", "작업 실패", e); done(cb, false, e.message ?: e.javaClass.simpleName) }
    }

    private fun takeFocus() {
        if (focus != null) return
        val f = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
            .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
            .setOnAudioFocusChangeListener({ c ->
                // 전화가 오거나 다른 앱이 소리를 가져가면 멈춘다. 그때까지의 녹음은 저장된다
                if (c == AudioManager.AUDIOFOCUS_LOSS || c == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) { Native.stop(); js("window.onFocusLost && onFocusLost()") }
            }, main).build()
        am.requestAudioFocus(f); focus = f
    }
    private fun dropFocus() { focus?.let { am.abandonAudioFocusRequest(it) }; focus = null }

    override fun onRequestPermissionsResult(rc: Int, p: Array<out String>, r: IntArray) {
        permCb?.let { done(it, true, checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) }
        permCb = null
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(rc: Int, res: Int, d: Intent?) {
        val (cb, arg) = waiting ?: return
        waiting = null
        val uris = ArrayList<Uri>()
        if (res == RESULT_OK && d != null) { d.clipData?.let { c -> for (i in 0 until c.itemCount) uris.add(c.getItemAt(i).uri) }; if (uris.isEmpty()) d.data?.let { uris.add(it) } }
        if (uris.isEmpty()) { done(cb, true, JSONArray()); return }
        when (rc) {
            PICK_AUDIO -> async(cb) { importAll(arg, uris) }
            PICK_IR -> async(cb) { importIr(uris) }
            PICK_COVER -> async(cb) { runCatching { Video.takePhoto(android.graphics.ImageDecoder.createSource(contentResolver, uris[0]), songs.cover(arg)) }.getOrElse { error("이 사진은 읽지 못했습니다") }; true }
            PICK_BACKUP -> async(cb) { contentResolver.openInputStream(uris[0]).use { songs.unpack(requireNotNull(it)) } }
        }
    }

    /** 받아 둔 울림 파일(wav 등) 또는 그것들이 든 zip */
    internal fun importIr(uris: List<Uri>): JSONArray {
        val a = JSONArray(); val box = File(cacheDir, "ir").apply { deleteRecursively(); mkdirs() }
        fun one(u: Uri, name: String) {
            val tmp = File(cacheDir, "ir.wav"); val out = File(songs.ir, Songs.newId("u") + ".wav")
            try {
                Media.decode(this, u, tmp)
                check(Native.wavInfo(tmp.path).let { it[0] > 0 && it[0] / it[2].coerceAtLeast(1) <= 30 }) { "울림 파일이 아닙니다" }
                check(Native.resample(tmp.path, out.path)) { "읽지 못했습니다" }
                a.put(JSONObject().put("file", out.name).put("name", name.substringAfterLast('/').substringBeforeLast('.').take(40)))
            } catch (e: Exception) { out.delete(); a.put(JSONObject().put("name", name).put("error", e.message ?: "읽지 못했습니다")) } finally { tmp.delete() }
        }
        for (u in uris) {
            val name = Media.displayName(this, u)
            if (!name.endsWith(".zip", true)) { one(u, name); continue }
            var n = 0
            contentResolver.openInputStream(u)!!.use { s -> java.util.zip.ZipInputStream(s.buffered()).use { z ->
                while (n < 40) {
                    val e = z.nextEntry ?: break
                    if (e.isDirectory || e.name.contains("__MACOSX") || !Regex(".*\\.(wav|flac|aif|aiff|mp3|m4a|ogg)", RegexOption.IGNORE_CASE).matches(e.name)) continue
                    val f = File(box, "${n++}." + e.name.substringAfterLast('.')); f.outputStream().use { o -> val b = ByteArray(65536); var t = 0L; while (t < 60_000_000) { val r = z.read(b); if (r < 0) break; o.write(b, 0, r); t += r } }
                    one(Uri.fromFile(f), e.name); f.delete()
                }
            } }
            if (n == 0) a.put(JSONObject().put("name", name).put("error", "안에 소리 파일이 없습니다"))
        }
        return a
    }

    internal fun importAll(song: String, uris: List<Uri>): JSONArray {
        val a = JSONArray()
        uris.forEachIndexed { i, u ->
            val name = Media.displayName(this, u)
            js("window.onImport && onImport(${i + 1}, ${uris.size}, ${JSONObject.quote(name)})")
            val tmp = File(cacheDir, "in.wav")
            try {
                Media.decode(this, u, tmp)
                a.put(adopt(song, tmp).put("name", name.substringBeforeLast('.')))
            } catch (e: Exception) { a.put(JSONObject().put("name", name).put("error", e.message ?: "읽지 못했습니다")) } finally { tmp.delete() }
        }
        return a
    }
    private fun adopt(song: String, wav: File): JSONObject {
        val out = songs.audio(song, Songs.newId("a") + ".wav")
        if (!Native.resample(wav.path, out.path)) { out.delete(); error("소리를 옮기지 못했습니다") }
        return info(out)
    }
    private fun info(f: File): JSONObject { val i = Native.wavInfo(f.path); check(i[0] > 0) { "소리 파일이 비어 있습니다" }; return JSONObject().put("file", f.name).put("frames", i[0]).put("ch", i[1]) }

    // 폰에 처음부터 있는 것과, 사람이 꽂거나 연결한 것을 가른다. 폰마다 이어폰을 다른 종류로 알려 주기도 해서, 모르는 종류도 꽂은 것으로 본다
    private val ownOut = setOf(0, 1, 2, 9, 10, 14, 18, 20, 21, 24, 25, 28, 29)
    private val ownIn = setOf(0, 9, 10, 15, 16, 17, 18, 20, 21, 25, 28, 29)
    private val usbKinds = setOf(11, 12, 13, 22); private val btKinds = setOf(7, 8, 23, 26, 27, 30)
    private fun nameOf(d: AudioDeviceInfo) = d.productName?.toString()?.takeIf { it.isNotBlank() && it != Build.MODEL && it != Build.DEVICE } ?: ""
    private fun ears(): List<AudioDeviceInfo> = am.getDevices(AudioManager.GET_DEVICES_OUTPUTS).filter { it.type !in ownOut }
    /** 가상 폰에는 이어폰을 꽂을 수 없어서, 시험할 때만 꽂은 척한다 */
    private fun fake(k: String): String? = if (BuildConfig.DEBUG) getSharedPreferences("fake", MODE_PRIVATE).getString(k, null) else null
    /** 소리가 나는 곳. mic 는 꽂은 이어폰에 앱이 쓸 수 있는 마이크가 있는지 */
    private fun route(): JSONObject {
        fake("route")?.let { return JSONObject(it) }
        val l = ears(); val bt = l.firstOrNull { it.type in btKinds }; val usb = l.firstOrNull { it.type in usbKinds }; val wire = l.firstOrNull { it.type !in btKinds && it.type !in usbKinds }
        val (t, x) = when { bt != null -> "bt" to bt; usb != null -> "usb" to usb; wire != null -> "wired" to wire; else -> "speaker" to null }
        val mic = am.getDevices(AudioManager.GET_DEVICES_INPUTS).any { it.type !in ownIn && it.type !in btKinds }
        // 이어폰을 못 찾을 때 까닭을 살필 수 있게, 폰이 알려 준 장치 번호를 함께 준다
        val raw = am.getDevices(AudioManager.GET_DEVICES_ALL).joinToString(" ") { (if (it.isSink) "o" else "i") + it.type }
        return JSONObject().put("type", t).put("name", x?.let { nameOf(it) } ?: "").put("mic", mic).put("raw", raw)
    }

    inner class Bridge {
        private val ctx get() = this@MainActivity
        private val prefs get() = getSharedPreferences("app", MODE_PRIVATE)

        @JavascriptInterface fun about(): String = JSONObject().put("version", BuildConfig.VERSION_NAME).put("code", BuildConfig.VERSION_CODE).put("mic", checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED)
            .put("raw", am.getProperty(AudioManager.PROPERTY_SUPPORT_AUDIO_SOURCE_UNPROCESSED) == "true").put("free", filesDir.usableSpace).put("model", Build.MODEL).toString()
        @JavascriptInterface fun getPref(k: String): String = prefs.getString(k, "") ?: ""
        @JavascriptInterface fun setPref(k: String, v: String) { prefs.edit().putString(k, v).apply() }

        // 곡
        @JavascriptInterface fun list(): String = songs.list().toString()
        @JavascriptInterface fun create(json: String): String { val id = Songs.newId("s"); songs.save(id, json); return id }
        @JavascriptInterface fun load(id: String): String { Native.clearProject(); runCatching { songs.clean(id) }; return songs.load(id)?.toString() ?: "" }
        @JavascriptInterface fun save(id: String, json: String): String = runCatching { songs.save(id, json); "" }.getOrElse { it.message ?: "저장하지 못했습니다" }
        @JavascriptInterface fun remove(id: String) { Native.clearProject(); songs.remove(id) }
        @JavascriptInterface fun restore(id: String) = songs.restore(id)
        @JavascriptInterface fun copy(cb: String, id: String, name: String) = async(cb) { songs.copy(id, name) }
        @JavascriptInterface fun audioPath(id: String): String = songs.audioDir(id).path
        @JavascriptInterface fun closeSong() { Native.clearProject(); RecService.end(ctx); dropFocus() }

        // 소리
        @JavascriptInterface fun open(input: Boolean, preset: Int, device: Int, safe: Boolean): String = Native.open(input, preset, device, safe)
        @JavascriptInterface fun closeAudio() { Native.close(); RecService.end(ctx); dropFocus() }
        @JavascriptInterface fun info(): String = Native.info() + " | est " + Native.estimate()
        @JavascriptInterface fun estimate(): Double = Native.estimate().toDouble()
        @JavascriptInterface fun look(): Int = Native.look()
        @JavascriptInterface fun setState(t: String): String = Native.setState(t)
        @JavascriptInterface fun play(from: Double, a: Double, b: Double, stopAt: Double) { takeFocus(); RecService.start(ctx, false); Native.play(from.toLong(), a.toLong(), b.toLong(), stopAt.toLong()) }
        @JavascriptInterface fun startRec(song: String, from: Double, countIn: Double, stopAt: Double, latency: Double): String {
            takeFocus(); RecService.start(ctx, true)
            val f = songs.audio(song, Songs.newId("r") + ".wav")
            return if (Native.startRec(f.path, from.toLong(), countIn.toLong(), stopAt.toLong(), latency.toLong())) f.name else ""
        }
        @JavascriptInterface fun stop() = Native.stop()
        @JavascriptInterface fun stopRec(cb: String) { Thread { val r = Native.stopRec(); done(cb, true, JSONArray(r.toList())) }.start() }
        @JavascriptInterface fun idle() { RecService.end(ctx); dropFocus() }
        @JavascriptInterface fun status(): String { val s = Native.status(); return s.joinToString(",") + "," + Native.position() }
        @JavascriptInterface fun trackPeaks(ids: String): String = ids.split(',').joinToString(",") { Native.trackPeak(it.toIntOrNull() ?: -1).toString() }
        @JavascriptInterface fun recPeaks(from: Int): String = Base64.encodeToString(Native.recPeaks(from), Base64.NO_WRAP)
        @JavascriptInterface fun options(gain: Float, click: Float, metro: Boolean, mon: Boolean, track: Int) = Native.options(gain, click, metro, mon, track)
        @JavascriptInterface fun tuner(): Float = Native.tuner()
        @JavascriptInterface fun loudness(cb: String, state: String, ids: String) = async(cb) { JSONArray(ids.split(',').map { Native.loudness(state, it.toInt()).toDouble() }) }
        @JavascriptInterface fun irPath(): String = songs.ir.path
        @JavascriptInterface fun pickIr(cb: String) { pick(PICK_IR, cb, "", arrayOf("audio/*", "application/zip", "application/octet-stream"), true) }
        @JavascriptInterface fun removeIr(name: String) { if (Songs.IR.matches(name)) File(songs.ir, name).delete() }
        /** 무료로 공개된 울림 자료실(요크 대학교 OpenAIR)을 인터넷 앱에서 연다 */
        @JavascriptInterface fun openLibrary() { main.post { runCatching { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.openair.hosted.york.ac.uk"))) } } }
        @JavascriptInterface fun inputs(): String {
            fake("inputs")?.let { return it }
            val a = JSONArray(); val seen = HashSet<Int>()
            for (d in am.getDevices(AudioManager.GET_DEVICES_INPUTS)) {
                val k = when (d.type) { AudioDeviceInfo.TYPE_BUILTIN_MIC -> "폰 마이크"; in ownIn -> continue; AudioDeviceInfo.TYPE_WIRED_HEADSET -> "이어폰 마이크"; in btKinds -> "블루투스 마이크"; else -> nameOf(d).ifEmpty { "꽂은 마이크" } }
                if (seen.add(d.type)) a.put(JSONObject().put("id", d.id).put("type", d.type).put("name", k))
            }
            return a.toString()
        }
        @JavascriptInterface fun route(): String = ctx.route().toString()
        @JavascriptInterface fun calibrate(cb: String) { Thread {
            Native.calStart(); var k = 0
            while (Native.calRunning() && k++ < 100) Thread.sleep(50)
            if (Native.calRunning()) { Native.calCancel(); done(cb, false, "소리 장치가 답하지 않습니다") } else done(cb, true, Native.calFinish())
        }.start() }

        // 파일
        @JavascriptInterface fun repair(song: String, file: String): String = runCatching { val f = songs.audio(song, file); Native.repair(f.path); ctx.info(f).toString() }.getOrDefault("")
        @JavascriptInterface fun peaks(cb: String, song: String, file: String) { Thread {
            runCatching { Base64.encodeToString(Native.peaks(songs.audio(song, file).path), Base64.NO_WRAP) }.onSuccess { done(cb, true, it) }.onFailure { done(cb, false, it.message) }
        }.start() }
        /** 반주에서 전주와 절이 바뀌는 때(초)를 찾는다 */
        @JavascriptInterface fun verses(cb: String, song: String, file: String) { Thread {
            runCatching { Native.verses(songs.audio(song, file).path).toList().let { JSONObject().put("start", it[0]).put("end", it[1]).put("score", it[2]).put("bounds", JSONArray(it.drop(3))) } }.onSuccess { done(cb, true, it) }.onFailure { done(cb, false, it.message) }
        }.start() }
        @JavascriptInterface fun pickAudio(cb: String, song: String) { pick(PICK_AUDIO, cb, song, arrayOf("audio/*", "video/*", "application/ogg"), true) }
        @JavascriptInterface fun pickBackup(cb: String) { pick(PICK_BACKUP, cb, "", arrayOf("application/zip", "application/octet-stream"), false) }
        private fun pick(code: Int, cb: String, arg: String, types: Array<String>, many: Boolean) = main.post {
            waiting = cb to arg
            val i = Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, types).putExtra(Intent.EXTRA_ALLOW_MULTIPLE, many)
            @Suppress("DEPRECATION")
            runCatching { startActivityForResult(i, code) }.onFailure { waiting = null; done(cb, false, "파일을 고르는 앱을 열지 못했습니다") }
        }.let { }

        /** {type, src, ...} 를 받아 새 소리 파일을 만든다 */
        @JavascriptInterface fun job(cb: String, song: String, json: String) = async(cb) {
            val j = JSONObject(json); val src = songs.audio(song, j.optString("src", "none.wav")); val out = songs.audio(song, Songs.newId("p") + ".wav")
            val ok = when (j.getString("type")) {
                "denoise" -> Native.denoise(src.path, out.path, j.getInt("mode"), j.getDouble("amount").toFloat())
                "tune" -> Native.tune(src.path, out.path, j.getInt("key"), j.getInt("scale"), j.getDouble("amount").toFloat(), j.getBoolean("robot"))
                "stretch" -> Native.stretch(src.path, out.path, j.getLong("from"), j.getLong("len"), j.getDouble("speed").toFloat(), j.getDouble("semis").toFloat(), j.getBoolean("voice"))
                "breath" -> Native.breath(src.path, out.path, j.getDouble("amount").toFloat())
                // 조각 여러 개를 이펙트 없이 한 파일로 잇는다
                "join" -> Native.render(j.getString("state"), out.path, "wav24", 0, j.getInt("track"), j.getLong("from"), j.getLong("to"), 0f).isEmpty()
                "reverse" -> Native.reverse(src.path, out.path, j.getLong("from"), j.getLong("len"))
                "drums" -> Native.drums(out.path, j.getString("pattern"), j.getInt("kit"), j.getDouble("bpm"), j.getInt("beats"), j.getInt("bars"), j.getDouble("swing").toFloat())
                else -> false
            }
            if (!ok) { out.delete(); error("처리를 마치지 못했습니다") }
            ctx.info(out)
        }
        @JavascriptInterface fun topLevel(cb: String, song: String, file: String, from: Double, len: Double) = async(cb) { Native.topLevel(songs.audio(song, file).path, from.toLong(), len.toLong()).toDouble() }
        @JavascriptInterface fun jobProgress(): Float = Native.jobProgress()
        @JavascriptInterface fun jobCancel() { Video.stop = true; Native.jobCancel() }

        private fun why(e: String) = when (e) { "empty" -> "저장할 소리가 없습니다"; "cancel" -> "취소했습니다"; "missing" -> "소리 파일이 없어진 조각이 있습니다"; else -> "저장하지 못했습니다. 남은 공간을 확인해 주세요" }
        /** 완성곡 저장. tracks 가 있으면 트랙마다 따로 저장한다 */
        @JavascriptInterface fun export(cb: String, json: String) = async(cb) {
            val j = JSONObject(json); val fmt = j.getString("format"); val name = j.getString("name"); val state = j.getString("state")
            val ext = if (fmt.startsWith("wav")) "wav" else fmt; val mime = when (ext) { "mp3" -> "audio/mpeg"; "m4a" -> "audio/mp4"; else -> "audio/x-wav" }
            val uris = JSONArray()
            fun one(title: String, only: Int, sub: String) {
                val raw = File(cacheDir, "out." + if (ext == "m4a") "wav" else ext); val fin = if (ext == "m4a") File(cacheDir, "out.m4a") else raw
                try {
                    val e = Native.render(state, raw.path, if (ext == "m4a") "wav16" else fmt, j.optInt("kbps", 256), only, j.optLong("from", 0), j.optLong("to", -1), j.optDouble("lufs", 0.0).toFloat())
                    if (e.isNotEmpty()) error(why(e))
                    if (ext == "m4a") Media.toM4a(raw, fin, j.optInt("kbps", 256))
                    uris.put(Media.publish(ctx, fin, "$title.$ext", mime, sub).toString())
                } finally { raw.delete(); fin.delete() }
            }
            val t = j.optJSONArray("tracks")
            if (t == null) one(name, -1, "") else for (i in 0 until t.length()) { js("window.onImport && onImport(${i + 1}, ${t.length()}, '')"); val o = t.getJSONObject(i); one(o.getString("name"), o.getInt("id"), name) }
            JSONObject().put("uris", uris).put("mime", mime)
        }
        /** 썸네일 그림에 완성곡을 입혀 영상으로 묶는다. picture 는 jpg 를 base64 로 */
        @JavascriptInterface fun video(cb: String, json: String) = async(cb) {
            Video.stop = false; val j = JSONObject(json); val wav = File(cacheDir, "video.wav"); val m4a = File(cacheDir, "video.m4a"); val mp4 = File(cacheDir, "video.mp4")
            try {
                val e = Native.render(j.getString("state"), wav.path, "wav16", 0, -1, j.optLong("from", 0), j.optLong("to", -1), j.optDouble("lufs", 0.0).toFloat())
                if (e.isNotEmpty()) error(why(e))
                js("window.onImport && onImport(0)"); Media.toM4aBest(wav, m4a); wav.delete()
                Video.make(Base64.decode(j.getString("picture"), Base64.DEFAULT), m4a, mp4, j.getBoolean("wide")) { p -> js("window.onImport && onImport($p)") }
                JSONObject().put("uris", JSONArray().put(Media.publish(ctx, mp4, j.getString("name") + ".mp4", "video/mp4").toString())).put("mime", "video/mp4")
            } finally { wav.delete(); m4a.delete(); mp4.delete() }
        }
        @JavascriptInterface fun savePicture(cb: String, b64: String, name: String) = async(cb) {
            val f = File(cacheDir, "cover.jpg")
            try { f.writeBytes(Base64.decode(b64, Base64.DEFAULT)); JSONObject().put("uris", JSONArray().put(Media.publish(ctx, f, "$name.jpg", "image/jpeg").toString())).put("mime", "image/jpeg") } finally { f.delete() }
        }
        @JavascriptInterface fun pickCover(cb: String, song: String) { pick(PICK_COVER, cb, song, arrayOf("image/*"), false) }
        /** 골라 둔 사진. 없으면 빈 글자 */
        @JavascriptInterface fun cover(cb: String, song: String) = async(cb) { songs.cover(song).takeIf { it.exists() }?.let { Base64.encodeToString(it.readBytes(), Base64.NO_WRAP) } ?: "" }
        /** 유튜브 앱을 바로 연다. 없으면 보낼 앱을 고르게 한다 */
        @JavascriptInterface fun toYoutube(uri: String, title: String) { main.post {
            val u = Uri.parse(uri); val i = Intent(Intent.ACTION_SEND).setType("video/mp4").putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_TITLE, title).putExtra(Intent.EXTRA_SUBJECT, title).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            i.clipData = ClipData.newRawUri("", u)
            runCatching { startActivity(Intent(i).setPackage("com.google.android.youtube")) }.onFailure { js("window.onNoYoutube && onNoYoutube()"); runCatching { startActivity(Intent.createChooser(i, null)) } }
        } }
        @JavascriptInterface fun backup(cb: String, id: String, name: String) = async(cb) {
            val f = File(cacheDir, "backup.zip")
            try { f.outputStream().use { songs.backup(id, it) }; JSONObject().put("uris", JSONArray().put(Media.publish(ctx, f, "$name 백업.zip", "application/zip").toString())).put("mime", "application/zip") } finally { f.delete() }
        }
        @JavascriptInterface fun share(urisJson: String, mime: String) { main.post {
            val a = JSONArray(urisJson); val l = ArrayList<Uri>(); for (i in 0 until a.length()) l.add(Uri.parse(a.getString(i)))
            if (l.isEmpty()) return@post
            val i = if (l.size == 1) Intent(Intent.ACTION_SEND).putExtra(Intent.EXTRA_STREAM, l[0]) else Intent(Intent.ACTION_SEND_MULTIPLE).putParcelableArrayListExtra(Intent.EXTRA_STREAM, l)
            i.setType(mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.clipData = ClipData.newRawUri("", l[0]).also { c -> l.drop(1).forEach { c.addItem(ClipData.Item(it)) } }
            runCatching { startActivity(Intent.createChooser(i, null)) }
        } }

        // 새 버전. 녹음 작업 줄과 따로 돌려 서로 기다리지 않게 한다
        @JavascriptInterface fun updLook(cb: String) = aside(cb) { update.look() }
        @JavascriptInterface fun updFetch(cb: String, v: String) = aside(cb) { update.fetch(JSONObject(v)) { p -> js("window.onUpd && onUpd($p)") }; true }
        @JavascriptInterface fun updCancel() = update.cancel()
        @JavascriptInterface fun updAllowed(): Boolean = update.allowed()
        @JavascriptInterface fun updAskAllow(cb: String) { main.post { done(cb, runCatching { update.askAllow() }.isSuccess, null) } }
        @JavascriptInterface fun updInstall(cb: String) { main.post { runCatching { update.install() }.onSuccess { done(cb, true, null) }.onFailure { done(cb, false, it.message) } } }
        private fun aside(cb: String, task: () -> Any?) { Thread {
            try { done(cb, true, task()) } catch (e: Throwable) { android.util.Log.w("recstudio", "새 버전", e); done(cb, false, if (e is java.io.IOException) "net" else e.message ?: "net") }
        }.start() }

        // 폰
        @JavascriptInterface fun askMic(cb: String) { main.post {
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { done(cb, true, true); return@post }
            permCb = cb
            val p = arrayListOf(Manifest.permission.RECORD_AUDIO); if (Build.VERSION.SDK_INT >= 33) p.add(Manifest.permission.POST_NOTIFICATIONS)
            requestPermissions(p.toTypedArray(), 1)
        } }
        @JavascriptInterface fun appSettings() { main.post { runCatching { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null))) } } }
        /** 꾹 누른 것이 먹혔다고 손끝에 알린다 */
        @JavascriptInterface fun buzz() { main.post { web.performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS) } }
        @JavascriptInterface fun awake(on: Boolean) { main.post { if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) } }
    }

    companion object { private const val PICK_AUDIO = 11; private const val PICK_BACKUP = 12; private const val PICK_IR = 13; private const val PICK_COVER = 14 }
}
