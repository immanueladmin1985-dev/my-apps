package kr.immanuel.recstudio

import android.content.Intent
import android.net.Uri
import android.os.SystemClock
import android.provider.MediaStore
import android.util.Log
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.UiDevice
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.math.PI
import kotlin.math.sin

/** 가상 폰에서 녹음 → 편집 → 이펙트 → 저장까지 실제로 돌려 보고 화면을 찍는다. */
@RunWith(AndroidJUnit4::class)
class FlowTest {
    private val ins = InstrumentationRegistry.getInstrumentation()
    private val ctx = ins.targetContext
    private val dev = UiDevice.getInstance(ins)
    private lateinit var act: MainActivity
    private var shots = 0
    private val bad = ArrayList<String>()
    /** 하나가 틀려도 나머지를 끝까지 보고 마지막에 한꺼번에 알린다 */
    private fun soft(name: String, ok: Boolean) { if (!ok) { bad.add(name); log("BAD $name") } }

    private fun log(s: String) { Log.i("FLOW", s) }
    private fun raw(js: String): String {
        val l = CountDownLatch(1); var r = ""
        ins.runOnMainSync { act.web.evaluateJavascript(js) { r = it ?: ""; l.countDown() } }
        assertTrue("화면이 답하지 않음: $js", l.await(20, TimeUnit.SECONDS)); return r
    }
    private fun js(body: String, sec: Int = 60): Any? {
        raw("window.__r=null;(async()=>{$body})().then(v=>{window.__r=JSON.stringify({v:v===undefined?null:v})},e=>{window.__r=JSON.stringify({e:String(e&&e.stack||e)})});0")
        val end = SystemClock.elapsedRealtime() + sec * 1000
        while (SystemClock.elapsedRealtime() < end) {
            val t = raw("window.__r")
            if (t != "null") { val o = JSONObject(org.json.JSONTokener(t).nextValue() as String); check(!o.has("e")) { "화면 오류: " + o.getString("e") }; return o.opt("v") }
            Thread.sleep(80)
        }
        error("너무 오래 걸림: $body")
    }
    private fun shot(name: String) {
        Thread.sleep(1300)
        val d = File(ctx.getExternalFilesDir(null), "shots").apply { mkdirs() }
        dev.takeScreenshot(File(d, "%02d-%s.png".format(++shots, name)))
    }
    private fun launch() {
        ctx.startActivity(ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)!!.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    @Test fun whole() {
        ins.uiAutomation.grantRuntimePermission(ctx.packageName, android.Manifest.permission.RECORD_AUDIO)
        runCatching { ins.uiAutomation.grantRuntimePermission(ctx.packageName, android.Manifest.permission.POST_NOTIFICATIONS) }
        act = ins.startActivitySync(Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        for (i in 0..100) { if (raw("typeof app==='object'&&!!app.set") == "true") break; Thread.sleep(100) }
        raw("window.__err=[];window.addEventListener('error',e=>__err.push(e.message+' '+e.filename+':'+e.lineno));window.addEventListener('unhandledrejection',e=>__err.push('rej '+e.reason));0")
        shot("home-empty")
        js("createSong();await new Promise(z=>setTimeout(z,500))"); shot("edit-empty")
        val id = js("return app.id") as String

        // 음악 파일 불러오기: 44.1kHz 스테레오 → 48kHz
        val src = File(ctx.cacheDir, "music.wav"); wav(src, 44100, 2, 12)
        val got = act.importAll(id, listOf(Uri.fromFile(src))).getJSONObject(0); log("import $got")
        assertTrue(got.optString("error"), got.has("file")); assertEquals(12.0 * 48000, got.getDouble("frames"), 4000.0)
        js("const s=app.song;s.srcs['${got.getString("file")}']={frames:${got.getLong("frames")},ch:2,name:'반주'};const t=newTrack(s.nextId++,'반주',1);s.tracks.push(t);t.clips.push(clipFor(s,'${got.getString("file")}',0,0,${got.getLong("frames")}));fitView();commit()")

        // 재생: 위치가 실제 시간만큼 흐르는지
        js("setPos(0);startPlay(0)"); Thread.sleep(1500)
        val p1 = (js("return app.pos") as Number).toLong(); val t1 = SystemClock.elapsedRealtime(); Thread.sleep(2000)
        val p2 = (js("return app.pos") as Number).toLong(); val dt = SystemClock.elapsedRealtime() - t1
        log("play $p1 -> $p2 in ${dt}ms, ${js("return Nat.info()")}")
        assertTrue("재생이 흐르지 않음 $p1 $p2", p2 - p1 > dt * 48 * 0.7 && p2 - p1 < dt * 48 * 1.3)
        shot("playing"); js("if(app.playing)togglePlay();await new Promise(z=>setTimeout(z,300))")

        // 다른 창이 앞을 가리고 있으면 치우고 우리 앱을 앞으로
        if (dev.currentPackageName != ctx.packageName) { log("front ${dev.currentPackageName}"); launch(); Thread.sleep(2000) }
        // 손가락으로: 눌러 고르기 → 끌어 옮기기 → 끝 줄이기 → 서서히 작아지기 → 되돌리기
        val h0 = js("return app.hi").toString()
        js("app.set.snap=false;setPos(0);TL.sx=0;TL.fpp=4800;tlScroll(0,0)")
        fun at(x: String, y: String): Pair<Int, Int> { val a = org.json.JSONArray(js("const r=cv.getBoundingClientRect(),d=devicePixelRatio;return JSON.stringify([Math.round((r.left+$x)*d),Math.round((r.top+$y)*d)])") as String); val o = IntArray(2); ins.runOnMainSync { act.web.getLocationOnScreen(o) }; return a.getInt(0) + o[0] to a.getInt(1) + o[1] }
        val c = "app.song.tracks[1].clips[0]"
        at("xOf($c.start+$c.len/2)", "rowY(1)+45").let { dev.click(it.first, it.second) }; Thread.sleep(400)
        log("tap ${js("return JSON.stringify([app.clip,$c.id,app.playing,TL.sx,TL.fpp,xOf($c.start+$c.len/2),rowY(1),app.mode])")}"); soft("눌러서 골라지지 않음", js("return app.clip===$c.id&&!${'$'}('clipbar').hidden") == true); shot("tap")
        val a0 = at("xOf($c.start+$c.len/2)", "rowY(1)+45"); dev.swipe(a0.first, a0.second, a0.first + 150, a0.second, 30); Thread.sleep(400)
        val moved = (js("return $c.start") as Number).toLong(); log("drag clip start $moved"); soft("끌어서 옮겨지지 않음 $moved", moved > 60000)
        val e0 = at("xOf(clipEnd($c))-4", "rowY(1)+50"); dev.swipe(e0.first, e0.second, e0.first - 120, e0.second, 30); Thread.sleep(400)
        val cut = (js("return $c.len") as Number).toLong(); log("trim len $cut"); soft("끝이 줄지 않음 $cut", cut < got.getLong("frames") - 20000)
        val f0 = at("xOf(clipEnd($c))-16", "rowY(1)+15"); dev.swipe(f0.first, f0.second, f0.first - 90, f0.second, 30); Thread.sleep(400); shot("touch-edit")
        val fo = (js("return $c.fo") as Number).toLong(); log("fade out $fo"); soft("서서히 작아지기 손잡이 $fo", fo > 20000)
        val r0 = at("xOf(0)+40", "18"); dev.click(r0.first, r0.second); Thread.sleep(300); log("ruler tap ${js("return app.pos")}")
        js("while(app.hi>base)travel(-1)".replace("base", h0)); soft("되돌리기", (js("return $c.start") as Number).toLong() == 0L && (js("return $c.len") as Number).toLong() == got.getLong("frames"))
        js("app.set.snap=true;selectClip(0);fitView();setPos(0)")

        // 반주에 맞춰 녹음, 중간에 다른 앱으로 나갔다 오고 화면도 꺼 본다
        js("app.sel=1;setPos(0);app.set.count=1;await startRec()", 20); Thread.sleep(1200); shot("countdown"); Thread.sleep(3200); shot("recording")
        log("rec ${js("return JSON.stringify([!!app.rec,app.pos,Nat.info()])")}")
        dev.pressHome(); Thread.sleep(2500); dev.sleep(); Thread.sleep(2500); dev.wakeUp(); dev.executeShellCommand("wm dismiss-keyguard"); launch(); Thread.sleep(1500)
        assertEquals("화면을 끄면 녹음이 멈춤", true, js("return !!app.rec"))
        js("await finishRec()", 20); Thread.sleep(500); shot("recorded")
        val rec = JSONObject(js("const c=app.song.tracks[0].clips[0];return JSON.stringify(Object.assign({},c||{},app.song.srcs[c&&c.src]))") as String); log("clip $rec")
        assertTrue("녹음 길이가 짧음 $rec", rec.getDouble("len") > 9 * 48000)

        // 구간만 다시 녹음
        js("app.range={a:96000,b:192000};await startRec()", 20)
        for (i in 0..100) { if (js("return !app.rec") == true) break; Thread.sleep(200) }
        val clips = js("return JSON.stringify(app.song.tracks[0].clips.map(c=>[c.start,c.len]))"); log("punch $clips"); shot("punch")
        assertTrue("구간 녹음 결과 $clips", (clips as String).contains("[96000,96000]"))
        js("toggleRange();app.clip=0;showClipbar()")

        // 이펙트와 오래 걸리는 처리. 실제 소리가 있는 반주 트랙에 건다
        js("app.sel=app.song.tracks[1].id;renderHeads();fxSheet()"); shot("fx")
        js("fxOpen='eq';const t=cur();t.preset='발라드';t.fx=presetFx(PRESETS.find(p=>p[0]==='발라드')[1]);commit(1);fxSheet()"); shot("fx-eq")
        js("closeSheet();const t=cur();t.clean={on:true,mode:0,amount:.7};t.tune={on:true,key:9,scale:1,amount:1,robot:false};commit(1);if(!(await runNeeds()))throw new Error('처리 실패')", 120)
        assertEquals(2, (js("return Object.keys(app.song.proc).length") as Number).toInt())
        js("const [t,c]=[app.song.tracks[1],app.song.tracks[1].clips[0]];selectClip(c.id);await applySpeed(false,t,c,1.25,2,true)", 120); shot("clip")
        assertEquals(12.0 * 48000 / 1.25, (js("return app.song.tracks[1].clips[0].len") as Number).toDouble(), 4000.0)
        js("travel(-1);travel(1)")
        js("trackSheet()"); shot("track"); js("recSheet()"); shot("rec-settings"); js("calSheet()"); shot("calibrate"); js("beatSheet()"); shot("beat"); js("mixSheet()"); shot("mix"); js("exportSheet()"); shot("export"); js("closeSheet();setMode('auto')"); shot("volume-line"); js("setMode('')")

        // 저장하고 다시 풀어 본다
        for ((f, m) in listOf("mp3" to "audio/mpeg", "m4a" to "audio/mp4", "wav24" to "audio/x-wav")) {
            val r = JSONObject((js("return JSON.stringify(await call('export',JSON.stringify({format:'$f',kbps:192,name:'가상 폰 시험 $f',state:stateText(app.song,dir)})))", 90)) as String)
            val u = Uri.parse(r.getJSONArray("uris").getString(0)); assertEquals(m, r.getString("mime"))
            val back = File(ctx.cacheDir, "back.wav"); Media.decode(ctx, u, back)
            val i = Native.wavInfo(back.path); log("export $f size ${ctx.contentResolver.openFileDescriptor(u, "r")!!.use { it.statSize }} -> ${i.toList()}")
            assertTrue("$f 길이", i[0] > 8 * 48000)
            ctx.contentResolver.query(u, arrayOf(MediaStore.MediaColumns.RELATIVE_PATH, MediaStore.MediaColumns.DISPLAY_NAME), null, null, null)!!.use { it.moveToFirst(); log("saved ${it.getString(0)}${it.getString(1)}") }
        }
        val b = JSONObject(js("saveNow();return JSON.stringify(await call('backup',app.id,'시험'))", 60) as String)
        val restored = ctx.contentResolver.openInputStream(Uri.parse(b.getJSONArray("uris").getString(0)))!!.use { act.songs.unpack(it) }
        assertEquals(act.songs.load(id)!!.getJSONArray("tracks").length(), act.songs.load(restored)!!.getJSONArray("tracks").length())

        // 녹음하다 갑자기 꺼진 곡 살리기
        val dead = act.songs.audio(id, "rdead.wav"); wav(dead, 48000, 1, 5); java.io.RandomAccessFile(dead, "rw").use { it.seek(4); it.write(ByteArray(4)); it.seek(40); it.write(ByteArray(4)) }
        js("app.song.pending={file:'rdead.wav',track:1,from:0,countIn:0,a:-1,b:-1,lat:3000};saveNow();const i=app.id;app.song=null;await openSong(i)"); shot("recovered")
        assertEquals(5.0 * 48000 - 3000, (js("return app.song.tracks[0].clips.find(c=>c.src==='rdead.wav').len") as Number).toDouble(), 10.0)

        js("closeSong()"); shot("home-list")
        js("openSong(app.id)"); dev.setOrientationLeft(); Thread.sleep(1500); shot("landscape"); dev.setOrientationNatural(); Thread.sleep(800)
        assertEquals("[]", js("return JSON.stringify(window.__err)"))
        assertTrue("틀린 것: $bad", bad.isEmpty())
    }

    private fun wav(f: File, rate: Int, ch: Int, sec: Int) {
        val n = rate * sec; val b = ByteBuffer.allocate(44 + n * ch * 2).order(ByteOrder.LITTLE_ENDIAN)
        b.put("RIFF".toByteArray()).putInt(36 + n * ch * 2).put("WAVEfmt ".toByteArray()).putInt(16).putShort(1).putShort(ch.toShort()).putInt(rate).putInt(rate * ch * 2).putShort((ch * 2).toShort()).putShort(16)
        b.put("data".toByteArray()).putInt(n * ch * 2)
        val notes = doubleArrayOf(220.0, 261.63, 293.66, 329.63)
        for (i in 0 until n) { val t = i.toDouble() / rate; val h = notes[(t * 2).toInt() % 4]; val env = 1 - (t * 2) % 1.0 * 0.7; val v = (sin(2 * PI * h * t) + 0.4 * sin(4 * PI * h * t)) * env * 7000; repeat(ch) { b.putShort(v.toInt().toShort()) } }
        f.writeBytes(b.array())
    }
}
