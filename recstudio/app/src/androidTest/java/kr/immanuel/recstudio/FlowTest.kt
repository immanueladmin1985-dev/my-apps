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
        // 빈 값이 글자로 새어 나오거나 아이콘이 안 뜨는 곳이 없는지 화면마다 본다
        val leak = raw("(()=>{const w=document.body.innerText.match(/(^|\\s)(null|undefined|NaN)(?=\\s|$)|\\[object/);const m=document.querySelector('.im u'),g=m?getComputedStyle(m).webkitMaskImage:'data:';return (w?w[0].trim():'')+(g.includes('data:')?'':' 아이콘')})()")
        soft("$name 화면에 이상한 글자 $leak", leak == "\"\"")
        val d = File(ctx.getExternalFilesDir(null), "shots").apply { mkdirs() }
        dev.takeScreenshot(File(d, "%02d-%s.png".format(++shots, name)))
    }
    private fun launch() {
        ctx.startActivity(ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)!!.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    /** 이어폰을 꽂은 척, 뺀 척하며 화면이 바로 따라 바뀌는지 본다 */
    private fun ears() {
        val p = InstrumentationRegistry.getInstrumentation().targetContext.getSharedPreferences("fake", 0); val phone = "{\"id\":0,\"type\":15,\"name\":\"폰 마이크\"}"
        fun plug(r: String?, i: String?) { p.edit().putString("route", r).putString("inputs", i).commit(); js("onRoute()"); Thread.sleep(400) }
        log("route ${js("return Nat.route()")}")
        plug("{\"type\":\"speaker\",\"name\":\"\",\"mic\":false,\"raw\":\"o2 i15\"}", "[$phone]"); js("${'$'}('setup').scrollTop=400;inputSheet()"); shot("ear-none")
        plug("{\"type\":\"wired\",\"name\":\"\",\"mic\":false,\"raw\":\"\"}", "[$phone]"); shot("ear-plain"); soft("이어폰을 꽂아도 창이 그대로", js("return /유선 이어폰 연결됨/.test(document.querySelector('.sheet').textContent)") == true)
        plug("{\"type\":\"usb\",\"name\":\"Samsung USB C Earphones\",\"mic\":true,\"raw\":\"\"}", "[$phone,{\"id\":0,\"type\":22,\"name\":\"Samsung USB C Earphones\"}]"); shot("ear-mic"); soft("이어폰 마이크가 안 보임", (js("return document.querySelectorAll('.sheet .irr').length") as Number).toInt() == 3)
        js("earSheet()"); shot("ear-sheet"); js("closeSheet()"); shot("ear-setup")
        plug(null, null); js("closeSheet();${'$'}('setup').scrollTop=0")
    }

    /** 웹 화면 안의 자리를 폰 화면의 점으로 바꾼다 */
    private fun spot(x: String, y: String): Pair<Int, Int> { val a = org.json.JSONArray(js("const d=devicePixelRatio,r=cv.getBoundingClientRect();return JSON.stringify([Math.round(($x)*d),Math.round(($y)*d)])") as String); val o = IntArray(2); ins.runOnMainSync { act.web.getLocationOnScreen(o) }; return a.getInt(0) + o[0] to a.getInt(1) + o[1] }
    private fun mid(q: String, i: Int = 0) = spot("(b=>b.left+b.width/2)(document.querySelectorAll('$q')[$i].getBoundingClientRect())", "(b=>b.top+b.height/2)(document.querySelectorAll('$q')[$i].getBoundingClientRect())")
    /** 꾹 누른 채 끌고, 떼기 전에 화면을 찍는다 */
    private fun hold(a: Pair<Int, Int>, b: Pair<Int, Int>, name: String = "", wait: Long = 750) {
        val t0 = SystemClock.uptimeMillis()
        fun send(k: Int, x: Float, y: Float) { val e = android.view.MotionEvent.obtain(t0, SystemClock.uptimeMillis(), k, x, y, 0); e.source = android.view.InputDevice.SOURCE_TOUCHSCREEN; ins.uiAutomation.injectInputEvent(e, true); e.recycle() }
        send(0, a.first.toFloat(), a.second.toFloat()); Thread.sleep(wait)
        if (a != b) for (i in 1..24) { send(2, a.first + (b.first - a.first) * i / 24f, a.second + (b.second - a.second) * i / 24f); Thread.sleep(16) }
        if (name != "") shot(name)
        send(1, b.first.toFloat(), b.second.toFloat()); Thread.sleep(600)
    }
    /** 꾹 누르거나 꾹 눌러 끄는 동작들 */
    private fun holds() {
        val ids = "app.song.tracks.map(t=>t.id).join()"; val fx = js("return JSON.stringify(TL.fpp)")
        js("closeSheet();setMode('');selectClip(0);app.set.snap=false;TL.fpp=4800;TL.sy=0;setPos(0)")
        val o0 = js("return $ids") as String; val o1 = o0.split(",").let { listOf(it[1], it[0]) + it.drop(2) }.joinToString(",")
        val h1 = spot("r.left+24", "r.top+rowY(1)+36"); val h0 = spot("r.left+24", "r.top+rowY(0)+30")
        hold(h1, h0, "hold-order"); log("order $o0 -> ${js("return $ids")}"); soft("트랙 순서 바꾸기", js("return $ids+(TL.lift?'x':'')+(sheetOff?'y':'')") == o1)
        dev.click(h1.first, h1.second); Thread.sleep(500); soft("트랙 그림 누르면 메뉴", js("return !!sheetOff") == true); js("closeSheet();travel(-1)"); soft("트랙 순서 되돌리기", js("return $ids") == o0)
        hold(h1, h0, "", 60); soft("그냥 밀면 순서가 그대로", js("return $ids") == o0)
        // 고른 조각 위쪽의 점
        js("app.sel=app.song.tracks[1].id;selectClip(app.song.tracks[1].clips[0].id);setPos(0)"); val c = "app.song.tracks[1].clips[0]"; Thread.sleep(300)
        val f0 = spot("r.left+xOf($c.start)+4", "r.top+rowY(1)+13"); val f1 = spot("r.left+xOf($c.start)+64", "r.top+rowY(1)+13"); val was = js("return JSON.stringify([$c.start,$c.len])")
        hold(f0, f1, "hold-fade", 60); val fi = (js("return $c.fi") as Number).toLong(); log("fade $fi"); soft("점을 끌어 서서히 커지기 $fi", fi in 270000..300000 && js("return JSON.stringify([$c.start,$c.len])") == was); shot("faded"); js("travel(-1)")
        // 앞으로 가는 버튼: 누를 때마다 앞 조각으로, 꾹 누르면 맨 앞으로
        js("window.__h=app.hi;const t=app.song.tracks[1],n=splitClip(app.song,t,t.clips[0],144000);splitClip(app.song,t,n,336000);commit();app.sel=t.id;selectClip(0);setPos(400000)"); val back = ArrayList<Any?>()
        repeat(4) { dev.click(mid("#toStart").first, mid("#toStart").second); Thread.sleep(350); back.add(js("return app.pos")); if (it == 0) shot("step-back") }; log("back $back"); soft("앞 조각으로 $back", back.joinToString() == "336000, 144000, 0, 0")
        js("setPos(400000)"); hold(mid("#toStart"), mid("#toStart")); soft("꾹 누르면 맨 앞으로", js("return app.pos===0&&!app.playing") == true)
        js("setPos(380000);startPlay(380000);await new Promise(z=>setTimeout(z,500))"); val bp = js("const b=document.getElementById('toStart'),w=(n)=>new Promise(z=>setTimeout(z,n)),l=[];for(let i=0;i<2;i++){b.click();l.push(app.pos);await w(600);l.push(app.pos)};l.push(app.playing?1:0);Nat.stop();stopped();return l.join()") as String; log("back while playing $bp")
        soft("들으면서 앞 조각으로 $bp", bp.split(",").map { it.toDouble() }.let { it[0] == 336000.0 && it[1] > 336000 && it[1] < 408000 && it[2] == 144000.0 && it[3] > 144000 && it[4] == 1.0 }); js("while(app.hi>__h)travel(-1);setPos(0)")
        // 녹음 버튼과 박자 버튼
        hold(mid("#rec"), mid("#rec")); shot("hold-rec"); soft("녹음 버튼 꾹", js("return !app.rec&&/앞부분 듣기/.test(document.querySelector('.sheet').textContent)") == true); js("closeSheet()")
        val me = js("return !!app.set.metro"); hold(mid("#metro"), mid("#metro")); shot("hold-tempo"); soft("박자 버튼 꾹", js("return /빠르기/.test(document.querySelector('.sheet').textContent)&&!!app.set.metro===$me") == true); js("closeSheet()"); Thread.sleep(400)
        dev.click(mid("#metro").first, mid("#metro").second); Thread.sleep(400); soft("박자 버튼 누르기", js("return !!app.set.metro===!$me") == true); js("app.set.metro=$me;showButtons()")
        // 곡 표시 끌기
        js("selectClip(0);setPos(150000)"); val m0 = spot("r.left+xOf(192000)+14", "r.top+RH+12"); val m1 = spot("r.left+xOf(192000)+74", "r.top+RH+12"); hold(m0, m1, "hold-mark")
        val mt = js("return JSON.stringify([app.song.marks.map(m=>m.t),app.pos])"); log("marks $mt"); soft("곡 표시 끌기 $mt", js("const m=app.song.marks.find(m=>m.name==='1절');return m.t>470000&&m.t<490000&&app.pos===150000&&app.song.marks[2]===m") == true); js("travel(-1)")
        // 믹서
        js("toggleMixer(true)"); hold(mid(".mx img", 1), mid(".mx img", 0), "hold-mixer"); soft("믹서에서 순서 바꾸기", js("return $ids") == o1); js("travel(-1);toggleMixer(false)")
        // 페달
        js("app.sel=app.song.tracks[1].id;const t=cur();window.__c=t.chain;t.chain=[];addFx('eq');addFx('comp2');addFx('verb');FXP.cur=t.chain[0].u;openEditor();document.querySelector('.tiles').scrollLeft=999"); Thread.sleep(400); val ch = "cur().chain.map(x=>x.id).join()"
        hold(mid(".tiles .tile", 4), mid(".tiles .tile", 2), "hold-pedal"); log("chain ${js("return $ch")}"); soft("페달 순서 바꾸기", js("return $ch") == "verb,eq,comp2"); shot("pedal-moved"); js("closePanel();cur().chain=__c;commit();app.set.snap=true;TL.fpp=$fx;setPos(0)")
    }

    /** 빈칸 지우기, 연주 없는 곳 비우기, 절 표시 */
    private fun gaps() {
        val l = "JSON.stringify(app.song.tracks.map(t=>t.clips.map(c=>[c.start,c.len])))"; val fx = js("return TL.fpp").toString(); val pick = { t: String -> js("[...document.querySelectorAll('.rowbtn')].find(b=>/$t/.test(b.textContent)).click()"); Thread.sleep(300) }
        js("closeSheet();setMode('');selectClip(0);app.copy=null;app.range=null;app.set.snap=false;TL.fpp=4800;TL.sy=0;window.__h=app.hi;const t=app.song.tracks[1],c=t.clips[0],n=splitClip(app.song,t,c,96000),m=splitClip(app.song,t,n,192000);n.start+=96000;m.start+=192000;commit();setPos(0)"); Thread.sleep(300)
        val was = js("return $l"); log("gap $was"); val g = spot("r.left+xOf(144000)", "r.top+rowY(1)+42")
        hold(g, g); shot("gap-menu"); soft("빈칸 단추", js("return !!app.paste&&/빈칸 지우기/.test(document.getElementById('pmenu').textContent)&&document.getElementById('pmenu').children.length===1") == true)
        val b = mid("#pmenu button"); dev.click(b.first, b.second); Thread.sleep(500); shot("gap-sheet"); soft("빈칸 창", js("return document.querySelectorAll('.sheet .rowbtn').length===3") == true)
        val st = "app.song.tracks[1].clips.map(c=>c.start).join()"
        pick("바로 뒤"); soft("바로 뒤 조각만 ${js("return $st")}", js("return $st") == "0,96000,384000"); shot("gap-done"); js("travel(-1)")
        for ((n, w) in listOf("뒤 조각 모두" to "0,96000,288000", "모든 트랙" to "0,96000,288000")) { hold(g, g); dev.click(b.first, b.second); Thread.sleep(400); pick(n); log("$n ${js("return $l")}"); soft("$n ${js("return $st")}", js("return $st") == w); if (n[0] == '모') soft("표시도 당기기 ${js("return app.song.marks.map(m=>m.t).join()")}", js("return app.song.marks.map(m=>m.t).join()") == "0,96000,304000"); js("travel(-1)") }
        soft("빈칸 되돌리기", js("return $l") == was)
        // 복사한 것이 있으면 붙여넣기와 나란히 나온다
        js("app.copy=copyOf(app.song,new Set([app.song.tracks[1].clips[0].id]))"); hold(g, g); shot("gap-and-paste"); soft("단추 둘", js("return document.getElementById('pmenu').children.length===2") == true); js("closePaste();app.copy=null;while(app.hi>__h)travel(-1)")
        // 가운데 3초가 조용한 것으로 치고 비워 본다
        js("const t=app.song.tracks[1],c=t.clips[0];TL.peaks[c.src]=TL.peaks[c.src].slice().fill(8,400,700);app.sel=t.id;setPos(192000);await hushSheet(t,[c])"); shot("hush"); js("document.querySelector('.sheet .pri.wide').click()"); Thread.sleep(300)
        val hs = js("return JSON.stringify(app.song.tracks[1].clips.map(c=>[c.start,c.off,c.len]))"); log("hush $hs"); soft("비우기 $hs", js("const l=app.song.tracks[1].clips;return l.length===2&&l[1].start>300000&&l[1].start-l[1].off===l[0].start-l[0].off&&l[0].len<220000") == true); shot("hushed"); js("travel(-1);TL.peaks={};redraw()")
        // 전주 8초와 32초짜리 절 셋이 든 반주를 넣으면 표시가 저절로 달린다
        val f = File(ctx.cacheDir, "verses.wav"); verses(f); val got = act.importAll(js("return app.id") as String, listOf(Uri.fromFile(f))).getJSONObject(0)
        js("const o=call;window.__h=app.hi;app.song.marks=[];setPos(0);call=(n,...a)=>n==='pickAudio'?Promise.resolve([{file:'${got.getString("file")}',frames:${got.getLong("frames")},ch:1,name:'새 반주'}]):o(n,...a);try{await importFiles()}finally{call=o}for(let i=0;i<300&&!app.song.marks.length;i++)await new Promise(z=>setTimeout(z,50))", 40)
        val mk = js("return app.song.marks.map(m=>m.name+(m.t/48000).toFixed(1)).join()"); log("verses $mk"); shot("verses"); soft("절 표시 $mk", js("const m=app.song.marks,w=[['1절',9],['2절',41],['3절',73],['후주',105]];return w.every(([n,t])=>m.some(q=>q.name===n&&Math.abs(q.t/48000-t)<1.6))&&m[0].name==='전주'") == true)
        js("await new Promise(z=>setTimeout(z,300));markSheet()"); shot("mark-auto"); js("closeSheet();while(app.hi>__h)travel(-1);app.set.snap=true;TL.fpp=$fx;setPos(0)")
    }
    private fun verses(f: File) {
        val p = listOf(listOf(60, 64, 67), listOf(57, 60, 64), listOf(65, 69, 72), listOf(67, 71, 74), listOf(64, 67, 71), listOf(57, 60, 64), listOf(62, 65, 69), listOf(67, 71, 74), listOf(65, 69, 72), listOf(67, 71, 74), listOf(64, 67, 71), listOf(57, 60, 64), listOf(62, 65, 69), listOf(67, 71, 74), listOf(60, 64, 67), listOf(55, 59, 62))
        val all = p.takeLast(4) + p + p + p + listOf(listOf(58, 62, 65), listOf(63, 67, 70), listOf(61, 65, 68), listOf(60, 64, 67)); val rate = 24000; val n = rate + all.size * rate * 2
        val b = ByteBuffer.allocate(44 + n * 2).order(ByteOrder.LITTLE_ENDIAN); b.put("RIFF".toByteArray()).putInt(36 + n * 2).put("WAVEfmt ".toByteArray()).putInt(16).putShort(1).putShort(1).putInt(rate).putInt(rate * 2).putShort(2).putShort(16).put("data".toByteArray()).putInt(n * 2); repeat(rate) { b.putShort(0) }
        for (c in all) { val hz = c.map { 440 * Math.pow(2.0, (it - 69) / 12.0) }; for (k in 0..3) for (i in 0 until rate / 2) { val t = i.toDouble() / rate; b.putShort((hz.sumOf { sin(2 * PI * it * t) + 0.3 * sin(4 * PI * it * t) } * Math.exp(-3 * t) * minOf(1.0, t * 200) * 4500).toInt().toShort()) } }
        f.writeBytes(b.array())
    }
    /** 저장하는 창에서 이름을 정하면 그 이름으로 저장되는지. 저절로 붙은 곡 이름은 같이 바뀌고, 지은 이름은 그대로다 */
    private fun names() {
        fun saved(n: String) = ctx.contentResolver.query(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, arrayOf("_display_name"), "_display_name LIKE '$n%'", null, null)!!.use { it.count }
        fun state() = js("return JSON.stringify([app.song.name,app.song.file||'',fileName(app.song)])") as String
        js("closeSheet();window.__n=app.song.name;app.song.name='1월 3일 녹음';app.song.cover=null;delete app.song.file;commit();prefSet('export',{format:'mp3',kbps:192,lufs:0});exportSheet()"); shot("name-export")
        val p = mid(".fname .input"); dev.click(p.first, p.second); Thread.sleep(1500); shot("name-keyboard"); soft("이름 칸이 키보드에 안 가림", js("const r=document.querySelector('.fname .input').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight") == true)
        ins.sendStringSync("winter wind"); Thread.sleep(400); soft("이름 적기", js("return document.querySelector('.fname .input').value") == "winter wind"); shot("name-typed")
        ins.sendKeyDownUpSync(android.view.KeyEvent.KEYCODE_ENTER); Thread.sleep(900); val a = state(); log("name auto $a"); soft("저절로 붙은 곡 이름도 바뀜 $a", a == "[\"winter wind\",\"\",\"winter wind\"]")
        js("[...document.querySelectorAll('.sheet .seg button')].find(b=>b.textContent==='M4A').click()"); soft("형식 꼬리", js("return document.querySelector('.fname b').textContent") == ".m4a")
        js("[...document.querySelectorAll('.sheet .seg button')].find(b=>b.textContent==='MP3').click();const i=document.querySelector('.fname .input');i.value='겨울 바람: 최종.mp3';[...document.querySelectorAll('.sheet .two button')].find(b=>/저장/.test(b.textContent)).click()")
        for (k in 0..40) { Thread.sleep(500); if (saved("겨울 바람 최종.mp3") > 0) break }; val b = state(); log("name own $b"); soft("정한 이름으로 저장됨", saved("겨울 바람 최종.mp3") == 1); soft("지은 곡 이름은 그대로 $b", b == "[\"winter wind\",\"겨울 바람 최종\",\"겨울 바람 최종\"]"); Thread.sleep(800); shot("name-saved")
        js("travel(-1)"); val c = state(); js("travel(1);exportSheet()"); val d = js("return document.querySelector('.fname .input').value"); log("name undo $c again $d"); soft("되돌려도 이름은 그대로 $c", c == b); soft("다음에도 적혀 있음 $d", d == "겨울 바람 최종"); shot("name-again")
        js("closeSheet();saveNow()"); val cp = JSONObject(js("const id=await call('copy',app.id,'복사한 곡');const j=Nat.load(id);Nat.remove(id);return j") as String); soft("복사한 곡은 새 이름", cp.getString("name") == "복사한 곡" && !cp.has("file"))
        js("await coverSheet();document.querySelector('.sheet').scrollTop=9999"); shot("name-video"); js("const i=document.querySelector('.fname .input');i.value='영상 이름';closeSheet()"); soft("영상 창에서 정한 이름", js("return app.song.file") == "영상 이름")
        js("app.song.name=window.__n;delete app.song.file;app.song.cover=null;commit()")
    }
    /** 썸네일을 꾸미고 영상으로 만들어, 나온 파일을 다시 풀어 본다 */
    private fun youtube(id: String) {
        // 사진 대신 쓸 그림: 왼쪽은 파랑, 오른쪽은 노랑
        val pic = android.graphics.Bitmap.createBitmap(2400, 1600, android.graphics.Bitmap.Config.ARGB_8888); val cv = android.graphics.Canvas(pic); cv.drawColor(0xFF2F6FA8.toInt()); val pt = android.graphics.Paint().apply { color = 0xFFE8C46A.toInt() }; cv.drawRect(1200f, 0f, 2400f, 1600f, pt); for (i in 0..19) { pt.color = if (i % 2 == 0) 0xFF4D7A3E.toInt() else 0xFF8FB26B.toInt(); cv.drawCircle(i * 130f, 1300f, 120f, pt) }
        val jpg = File(ctx.cacheDir, "photo.jpg"); jpg.outputStream().use { pic.compress(android.graphics.Bitmap.CompressFormat.JPEG, 95, it) }; Video.takePhoto(android.graphics.ImageDecoder.createSource(jpg), act.songs.cover(id))
        js("closeSheet();exportSheet()"); shot("export-new"); js("app.song.cover=null;await coverSheet()"); shot("cover-plain"); js("closeSheet();Object.assign(app.song.cover,{photo:true,title:'겨울 숲길',sub:'팬플룻 연주'});await coverSheet()"); shot("cover-photo")
        val c0 = mid(".cover"); hold(c0, c0.first - 120 to c0.second, "", 60); val x = (js("return app.song.cover.wide.x") as Number).toDouble(); log("cover x $x"); soft("위아래로만 남는 사진이 옆으로 움직임 $x", x == 0.0)
        js("[...document.querySelectorAll('.sheet .seg button')].find(b=>/쇼츠/.test(b.textContent)).click()"); Thread.sleep(400); val c1 = mid(".cover"); hold(c1, c1.first - 120 to c1.second, "", 60); val y = (js("return app.song.cover.tall.x") as Number).toDouble(); log("cover tall x $y"); soft("사진 끌기 $y", y > 0.1); shot("cover-tall"); js("document.querySelector('.sheet').scrollTop=9999"); shot("cover-tall-low")
        js("[...document.querySelectorAll('.sheet .seg button')].find(b=>/가로/.test(b.textContent)).click();app.song.cover.title='아주 긴 제목을 가진 겨울 산책 팬플룻 연주곡';document.querySelector('.sheet').scrollTop=9999;const b=[...document.querySelectorAll('.sheet button')].find(b=>/그림 저장/.test(b.textContent));await new Promise(z=>setTimeout(z,300));b.click();await new Promise(z=>setTimeout(z,1500))"); shot("cover-low"); js("document.querySelector('.sheet').scrollTop=0"); shot("cover-long")
        ctx.contentResolver.query(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, arrayOf("_size", "width", "height", "relative_path"), "_display_name LIKE '%썸네일%'", null, "_id DESC")!!.use { val ok = it.moveToFirst(); val v = if (ok) "${it.getLong(0)} ${it.getInt(1)}x${it.getInt(2)} ${it.getString(3)}" else ""; log("thumb $v"); soft("썸네일 $v", ok && it.getLong(0) in 20_000..2_000_000 && it.getInt(1) == 1920) }
        for (wide in listOf(true, false)) {
            js("app.song.cover.title='겨울 숲길';app.song.cover.shape='${if (wide) "wide" else "tall"}';await coverSheet();window.__v=null;const o=call;call=(n,...a)=>{const p=o(n,...a);if(n==='video')p.then(r=>{window.__v=r.uris[0]},e=>{window.__v='E '+e.message});return p};[...document.querySelectorAll('.sheet button')].find(b=>/영상 만들기/.test(b.textContent)).click();setTimeout(()=>{call=o},8000)")
            val t0 = SystemClock.elapsedRealtime(); if (wide) { Thread.sleep(500); shot("video-making") }
            js("for(let i=0;i<1500&&!window.__v;i++)await new Promise(z=>setTimeout(z,100))", 170); val v = js("return String(window.__v)") as String; log("video $wide $v ${SystemClock.elapsedRealtime() - t0}ms"); soft("영상 만들기 $v", v.startsWith("content")); if (!v.startsWith("content")) continue
            Thread.sleep(600); if (wide) shot("video-done"); val u = Uri.parse(v); val m = android.media.MediaMetadataRetriever(); m.setDataSource(ctx, u); val g = { k: Int -> m.extractMetadata(k)?.toLongOrNull() ?: 0L }
            val size = ctx.contentResolver.openFileDescriptor(u, "r")!!.use { it.statSize }; val ms = g(9); val w = g(18); val h = g(19); val want = (js("return songEnd(app.song)/48") as Number).toLong(); log("video ${w}x$h ${ms}ms of $want size $size"); soft("영상 크기 ${w}x$h", if (wide) w > h && w * 9 == h * 16 else h > w && h * 9 == w * 16); soft("영상 길이 $ms $want", ms >= want - 100 && ms < want + 9000)
            // 그림을 되풀이해 붙인 자리에서도 색이 그대로인지 본다
            for (at in listOf(0L, 2_900_000L, 3_000_000L, 3_100_000L, 7_500_000L)) { val b = m.getFrameAtTime(at, android.media.MediaMetadataRetriever.OPTION_CLOSEST); if (b == null) { soft("$at 그림 없음", false); continue }; val p = b.getPixel(b.width / 40, b.height / 8); val q = b.getPixel(b.width * 39 / 40, b.height / 8); log("frame $at %06x %06x".format(p and 0xffffff, q and 0xffffff)); if (wide) soft("$at 색 %06x %06x".format(p and 0xffffff, q and 0xffffff), near(p, 0x2F6FA8) && near(q, 0xE8C46A)); if (at == 3_100_000L) File(File(ctx.getExternalFilesDir(null), "shots"), "%02d-frame-%s.png".format(++shots, if (wide) "wide" else "tall")).outputStream().use { b.compress(android.graphics.Bitmap.CompressFormat.PNG, 90, it) } }
            // 묶음이 이어지는 자리(3초)의 앞뒤 그림이 눈에 띄게 다르지 않은지 고르게 뽑은 점으로 견준다
            val pair = listOf(2_800_000L, 3_000_000L, 5_900_000L).mapNotNull { m.getFrameAtTime(it, android.media.MediaMetadataRetriever.OPTION_CLOSEST) }; var sum = 0; var top = 0; var cnt = 0
            for (b in pair.drop(1)) for (yy in 5..95 step 5) for (xx in 5..95 step 5) { val p = pair[0].getPixel(b.width * xx / 100, b.height * yy / 100); val q = b.getPixel(b.width * xx / 100, b.height * yy / 100); val d = listOf(16, 8, 0).maxOf { Math.abs((p shr it and 255) - (q shr it and 255)) }; sum += d; cnt++; top = maxOf(top, d) }
            log("seam mean ${sum.toDouble() / cnt} max $top"); soft("이어 붙인 자리 색 ${sum.toDouble() / cnt} $top", pair.size == 3 && sum.toDouble() / cnt < 1.5)
            m.release(); val wav = File(ctx.cacheDir, "vback.wav"); Media.decode(ctx, u, wav); val lv = Native.loudness("M 1 0 0 0 0 0\nB 120 4\nT 3 1 0 0 0 1\nC ${wav.path} 0 0 ${Native.wavInfo(wav.path)[0]} 1 0 0\n", 3); log("video loudness $lv"); soft("영상 소리 크기 $lv", lv in -15.5f..-12.5f); js("closeSheet()")
        }
    }
    private fun near(a: Int, b: Int) = listOf(16, 8, 0).all { Math.abs((a shr it and 255) - (b shr it and 255)) < 14 }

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
        js("const s=app.song;s.srcs['${got.getString("file")}']={frames:${got.getLong("frames")},ch:2,name:'반주',kind:'file'};const t=newTrack(s.nextId++,'반주',1);s.tracks.push(t);t.clips.push(clipFor(s,'${got.getString("file")}',0,0,${got.getLong("frames")}));fitView();commit()")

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
        js("app.set.snap=false;selectClip(0);setPos(0);TL.fpp=4800;tlMove(0,0)")
        fun at(x: String, y: String): Pair<Int, Int> { val a = org.json.JSONArray(js("const r=cv.getBoundingClientRect(),d=devicePixelRatio;return JSON.stringify([Math.round((r.left+$x)*d),Math.round((r.top+$y)*d)])") as String); val o = IntArray(2); ins.runOnMainSync { act.web.getLocationOnScreen(o) }; return a.getInt(0) + o[0] to a.getInt(1) + o[1] }
        val c = "app.song.tracks[1].clips[0]"
        at("xOf($c.start+$c.len/2)", "rowY(1)+45").let { dev.click(it.first, it.second) }; Thread.sleep(400)
        log("tap ${js("return JSON.stringify([app.clip,$c.id,app.playing,TL.px,TL.fpp,xOf($c.start+$c.len/2),rowY(1),app.mode])")}"); soft("눌러서 골라지지 않음", js("return app.clip===$c.id&&!${'$'}('ctool').hidden") == true); shot("tap")
        val a0 = at("xOf($c.start+$c.len/2)", "rowY(1)+45"); dev.swipe(a0.first, a0.second, a0.first + 150, a0.second, 30); Thread.sleep(400)
        val moved = (js("return $c.start") as Number).toLong(); log("drag clip start $moved"); soft("끌어서 옮겨지지 않음 $moved", moved > 60000)
        val e0 = at("xOf(clipEnd($c))-4", "rowY(1)+50"); dev.swipe(e0.first, e0.second, e0.first - 120, e0.second, 30); Thread.sleep(400)
        val cut = (js("return $c.len") as Number).toLong(); log("trim len $cut"); soft("끝이 줄지 않음 $cut", cut < got.getLong("frames") - 20000)
        // 조각 아래 단추: 손가락으로 메뉴를 열어 본다
        val mb = at("${'$'}('ctool').getBoundingClientRect().right-r.left-28", "${'$'}('ctool').getBoundingClientRect().top-r.top+28"); dev.click(mb.first, mb.second); Thread.sleep(500); soft("조각 메뉴가 안 열림", js("return !!app.cmenu&&!${'$'}('cmenu').hidden") == true); shot("clip-menu"); js("closeMenu()")
        val r0 = at("xOf(0)+40", "18"); dev.click(r0.first, r0.second); Thread.sleep(300); log("ruler tap ${js("return app.pos")}")
        js("while(app.hi>base)travel(-1)".replace("base", h0)); soft("되돌리기", (js("return $c.start") as Number).toLong() == 0L && (js("return $c.len") as Number).toLong() == got.getLong("frames"))
        // 옆으로 밀면 흰 줄 아래로 트랙이 지나가고, 이름 자리를 누르면 이펙트가 열린다
        js("selectClip(0);setPos(0)"); val w0 = at("TL.px+100", "rowY(1)+45"); dev.swipe(w0.first, w0.second, w0.first - 260, w0.second, 40); Thread.sleep(900)
        val went = (js("return app.pos") as Number).toLong(); log("scroll to $went"); soft("옆으로 밀어도 안 움직임 $went", went > 60000)
        js("setPos(0)"); val n0 = at("xOf(0)-(TL.px-HEAD)+24", "rowY(1)+58"); dev.click(n0.first, n0.second); Thread.sleep(500); soft("이펙트 단추", js("return app.panel==='fx'&&app.sel===app.song.tracks[1].id") == true); js("closePanel()")
        // 속도를 숫자로 적기
        js("app.clip=$c.id;speedSheet(...clipNow(),false,'speed')"); Thread.sleep(400); val nb = at("document.querySelector('.typed input').getBoundingClientRect().left-r.left+16", "document.querySelector('.typed input').getBoundingClientRect().top-r.top+20"); dev.click(nb.first, nb.second); Thread.sleep(1500); dev.executeShellCommand("input text 83"); Thread.sleep(700); shot("speed-number")
        soft("속도 숫자 ${js("return document.querySelector('.typed input').value")}", js("return document.querySelector('.typed input').value") == "83"); js("document.activeElement.blur()"); Thread.sleep(700)
        js("[...document.querySelectorAll('.sheet .btn.pri')].pop().click();for(let i=0;i<300&&(app.busy||$c.len===${got.getLong("frames")});i++)await new Promise(z=>setTimeout(z,50))", 40)
        val sl = (js("return $c.len") as Number).toDouble(); log("speed 83 -> $sl"); soft("속도 83% 길이 $sl", kotlin.math.abs(sl - got.getLong("frames") / 0.83) < 10); js("travel(-1)")

        // 음 하나만 나눠 손가락으로 늘리기: 앞뒤 조각은 제자리에 있고, 겹친 곳만 덮인다
        val tr = "app.song.tracks[1].clips"; js("TL.fpp=1200;const t=app.song.tracks[1],n=splitClip(app.song,t,$c,96000);splitClip(app.song,t,n,144000);app.clip=n.id;setPos(60000);commit()"); shot("split")
        js("${'$'}('ctool').lastChild.click();[...document.querySelectorAll('#cmenu button')].find(b=>/끌어서 늘리기/.test(b.textContent)).click()"); Thread.sleep(500); shot("stretch-mode")
        val s0 = at("xOf(144000)", "rowY(1)+42"); val s1 = at("xOf(192000)", "rowY(1)+42"); dev.swipe(s0.first, s0.second, s1.first, s1.second, 40)
        js("for(let i=0;i<200&&(app.busy||TL.st);i++)await new Promise(z=>setTimeout(z,50))", 30); shot("stretched")
        val st1 = js("return JSON.stringify($tr.map(c=>[c.start,c.len]))") as String; log("stretch $st1"); val sa = org.json.JSONArray(st1)
        soft("끌어서 늘리기 $st1", sa.length() == 3 && sa.getJSONArray(1).getLong(0) == 96000L && sa.getJSONArray(1).getLong(1) in 86000..106000 && sa.getJSONArray(0).getLong(1) == 96000L && sa.getJSONArray(2).getLong(0) == sa.getJSONArray(1).let { it.getLong(0) + it.getLong(1) })
        soft("늘린 소리가 비어 있음", js("const x=clipNow()[1];return (await call('topLevel',app.id,x.src,x.off,x.len))>0.05") == true)
        // 두 번 늘려도 처음 소리에서 다시 만든다
        js("const [t,x]=clipNow();await stretchTo(t,x,Object.assign({},stretchSpan(app.song,x,false,x.start+72000)))", 30); soft("다시 늘리기", js("const x=clipNow()[1],q=app.song.srcs[x.src];return x.len===72000&&q.st.src==='${got.getString("file")}'&&q.st.len===48000") == true); js("setMode('')")

        // 복사하면 화면도 조각도 그대로, 다른 트랙을 꾹 누르면 붙여넣기
        js("setPos(60000)"); val cn = (js("return $tr.length") as Number).toInt(); Thread.sleep(400); val cp = at("${'$'}('ctool').firstChild.children[1].getBoundingClientRect().left-r.left+24", "${'$'}('ctool').getBoundingClientRect().top-r.top+28"); dev.click(cp.first, cp.second); Thread.sleep(500); shot("copied")
        soft("복사하면 제자리", js("return !!app.copy&&app.pos===60000&&$tr.length===$cn") == true)
        val lp = at("xOf(120000)", "rowY(0)+42"); dev.swipe(lp.first, lp.second, lp.first, lp.second, 200); Thread.sleep(400); shot("paste-button"); soft("꾹 눌러도 단추가 안 뜸", js("return !!app.paste&&!${'$'}('pmenu').hidden") == true)
        val pb = at("${'$'}('pmenu').getBoundingClientRect().left-r.left+50", "${'$'}('pmenu').getBoundingClientRect().top-r.top+24"); dev.click(pb.first, pb.second); Thread.sleep(500); shot("pasted")
        val pr = js("const l=app.song.tracks[0].clips;return JSON.stringify(l.map(c=>[c.start,c.len,app.pos,app.sel]))"); log("paste $pr"); soft("붙여넣기 $pr", js("const l=app.song.tracks[0].clips;return l.length===1&&Math.abs(l[0].start-120000)<6000&&l[0].len===72000&&app.pos===60000&&app.clip===l[0].id") == true)
        // 다른 트랙에 놓인 조각은 끝을 끌어도 뒷소리가 나오지 않는다
        val p0 = at("xOf(clipEnd(app.song.tracks[0].clips[0]))", "rowY(0)+42"); dev.swipe(p0.first, p0.second, p0.first + 90, p0.second, 30); Thread.sleep(400); soft("뒷소리가 다시 나옴", (js("return app.song.tracks[0].clips[0].len") as Number).toLong() == 72000L)
        // 손가락으로 끌어 다른 트랙으로 옮겨도 마찬가지
        js("app.song.tracks[0].clips=[];app.clip=$tr[0].id;commit();setPos(0)"); Thread.sleep(300); val m0 = at("xOf(48000)", "rowY(1)+42"); val m1 = at("xOf(48000)", "rowY(0)+42"); dev.swipe(m0.first, m0.second, m1.first, m1.second, 40); Thread.sleep(500)
        val mv = js("const x=app.song.tracks[0].clips[0];if(!x)return 'none';trimEnd(app.song,x,9e9);return JSON.stringify([x.len,x.lo,x.hi])"); log("moved $mv"); soft("옮긴 조각 $mv", mv == "[96000,0,96000]")
        js("while(app.hi>base)travel(-1)".replace("base", h0)); js("setMode('');app.copy=null")
        js("app.set.snap=true;selectClip(0);fitView();setPos(0)")

        // 빈 트랙, 여러 조각 함께 옮기기, 잘라내어 흰 선에 붙이기, 고른 트랙에 파일 넣기, 곡 전체 보기
        js("addSheet()"); shot("add-track"); js("[...document.querySelectorAll('.sheet .pic')].find(b=>/빈 트랙/.test(b.textContent)).click()"); soft("빈 트랙", js("return app.song.tracks.length===3&&!app.song.tracks[2].clips.length&&!app.rec") == true)
        js("app.set.snap=false;TL.fpp=4800;const t=app.song.tracks[1],n=splitClip(app.song,t,$c,96000);n.start+=48000;commit();setPos(0);startMulti($c.id)"); val u0 = at("xOf(180000)", "rowY(1)+42"); dev.click(u0.first, u0.second); Thread.sleep(400); shot("multi")
        soft("여러 개 고르기", js("return app.multi.size===2") == true); dev.swipe(u0.first, u0.second, u0.first + 150, u0.second, 40); Thread.sleep(400)
        val md = js("return JSON.stringify($tr.map(x=>x.start))"); log("multi drag $md"); soft("함께 옮기기 $md", js("const l=$tr;return l[0].start>60000&&l[1].start-l[0].start===144000") == true)
        js("[...document.querySelectorAll('.keys5 button')].find(b=>/잘라내기/.test(b.textContent)).click()"); soft("잘라내기", js("return $tr.length===0&&app.copy.items.length===2") == true)
        js("setMode('');app.sel=app.song.tracks[2].id;setPos(240000);corner()"); shot("corner"); js("[...document.querySelectorAll('#corner button')].find(b=>/붙이기/.test(b.textContent)).click()"); soft("흰 선에 붙이기", js("const l=app.song.tracks[2].clips;return l.length===2&&l[0].start===240000&&l[1].start===384000") == true)
        js("const o=call;call=async()=>[{file:'${got.getString("file")}',frames:48000,ch:2,name:'넣은 소리'},{file:'${got.getString("file")}',frames:48000,ch:2,name:'넣은 소리'}];app.sel=app.song.tracks[0].id;setPos(48000);try{await importFiles(cur())}finally{call=o}"); soft("이 트랙에 파일 넣기", js("const l=app.song.tracks[0].clips;return app.song.tracks.length===3&&l.length===2&&l[0].start===48000&&l[1].start===96000") == true)
        js("const z=TL.fpp;fitAll();window.__fit=xOf(songEnd(app.song))<=TL.w&&app.pos===0;"); soft("전체 보기", js("return __fit") == true); shot("whole"); js("fitAll()")
        // 빈 곳을 꾹 눌러 끌어서 고르고, 그대로 합치기와 당겨서 합치기
        js("app.copy=null;app.set.snap=false;selectClip(0);TL.fpp=4800;setPos(240000)"); Thread.sleep(300); val b0 = at("xOf(150000)", "rowY(2)+70"); val b1 = at("xOf(500000)", "rowY(2)+16")
        dev.drag(b0.first, b0.second, b1.first, b1.second, 40); Thread.sleep(500); shot("box"); soft("끌어서 고르기 ${js("return app.mode+app.multi.size")}", js("return app.mode==='multi'&&app.multi.size===2") == true)
        js("window.__m=app.song.tracks[2].clips.map(c=>[c.start,c.len])"); js("moreSheet()"); shot("multi-more"); js("mergeSheet()"); shot("merge")
        val tap = { t: String -> js("[...document.querySelectorAll('.rowbtn')].find(b=>/$t/.test(b.textContent)).click();for(let i=0;i<200&&app.song.tracks[2].clips.length>1;i++)await new Promise(z=>setTimeout(z,50));await new Promise(z=>setTimeout(z,300))", 40) }
        tap("이대로"); log("merge ${js("return JSON.stringify([__m,app.song.tracks[2].clips.map(c=>[c.start,c.len]),app.mode])")}"); soft("이대로 합치기", js("const c=app.song.tracks[2].clips[0];return app.mode===''&&app.clip===c.id&&c.start===__m[0][0]&&c.len===__m[1][0]+__m[1][1]-__m[0][0]") == true); shot("merged")
        js("travel(-1);app.multi=new Set(app.song.tracks[2].clips.map(c=>c.id));setMode('multi');mergeSheet()"); tap("당겨서"); soft("당겨서 합치기", js("const c=app.song.tracks[2].clips[0];return c.start===__m[0][0]&&c.len===__m[0][1]+__m[1][1]") == true)
        js("travel(-1);app.multi=new Set(app.song.tracks.flatMap(t=>t.clips.map(c=>c.id)));setMode('multi');moreSheet()"); js("[...document.querySelectorAll('.rowbtn')].find(b=>/크기 키우기/.test(b.textContent)).click();await new Promise(z=>setTimeout(z,2500))"); soft("한꺼번에 크기 키우기", js("return app.song.tracks[2].clips.every(c=>c.gain>1)") == true); js("closeSheet();setMode('')")
        js("while(app.hi>base)travel(-1)".replace("base", h0)); js("app.copy=null;app.set.snap=true;selectClip(0);fitView();setPos(0)"); soft("되돌리기 뒤 트랙 수", js("return app.song.tracks.length===2&&$tr.length===1") == true)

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
        // 다시 녹음하기 전 것이 남아 있는지, 골라서 되돌아가는지
        assertEquals("2/2", js("const t=app.song.tracks[0],g=t.takes[0];return (g.cur+1)+'/'+g.list.length")); js("app.clip=app.song.tracks[0].clips[0].id;takeSheet()"); shot("takes")
        js("const t=app.song.tracks[0],n=pickTake(app.song,t,t.takes[0],0);commit()"); assertEquals(1, (js("return app.song.tracks[0].clips.length") as Number).toInt()); js("closeSheet();travel(-1)"); assertEquals(3, (js("return app.song.tracks[0].clips.length") as Number).toInt())

        // 가운데서 다시 녹음하면 카운트, 앞 한 마디, 녹음 차례로 간다. 앞의 소리는 그대로 남는다
        js("app.set.count=1;app.set.lead=1;setPos(192000);await startRec()", 20); val bar = (js("return beatF()*app.song.beats") as Number).toLong(); Thread.sleep(bar * 1000 / 48000 + 900); val ld = js("return JSON.stringify([app.rec.from,app.rec.a,app.rec.b,app.pos,document.getElementById('countdown')&&document.getElementById('countdown').className])"); shot("lead"); log("lead $ld")
        soft("앞부분 듣기 $ld", (ld as String).startsWith("[${192000 - bar},192000,-1,") && ld.contains("lead")); js("for(let i=0;i<200&&app.pos<300000;i++)await new Promise(z=>setTimeout(z,50));await finishRec()", 30)
        val lc = js("return JSON.stringify(app.song.tracks[0].clips.map(c=>[c.start,c.len]))"); log("lead clips $lc"); soft("흰 선부터 녹음 $lc", js("const l=app.song.tracks[0].clips,c=l.find(c=>c.start===192000);return !!c&&c.len>60000&&l.some(x=>x.start<96000)&&app.pos===192000") == true); js("travel(-1)")

        // 조각 메뉴의 기능을 반주 조각에 차례로 걸어 본다
        js("app.sel=app.song.tracks[1].id;app.clip=app.song.tracks[1].clips[0].id;await normalize(...clipNow())", 30); val gn = (js("return clipNow()[1].gain") as Number).toDouble(); log("normalize $gn"); soft("크기 키우기 $gn", gn > 1.2)
        js("const [t,c]=clipNow();await reverseClip(t,c)", 60); soft("거꾸로", js("return app.song.srcs[clipNow()[1].src].kind==='file'&&clipNow()[1].len>570000") == true); js("travel(-1)")
        for (k in listOf("denoise", "breath")) { js("const [t,c]=clipNow(),f=await remake('시험',c,{type:'$k',mode:0,amount:.7});if(!f)throw new Error('$k');app.song.srcs[f].raw=c.src;c.src=f;commit()", 90) }
        js("const [t,c]=clipNow();splitClip(app.song,t,c,200000);commit();joinSheet(t,c)"); shot("join")
        js("[...document.querySelectorAll('.rowbtn')].find(b=>/뒤 조각/.test(b.textContent)).click();for(let i=0;i<200&&app.song.tracks[1].clips.length>1;i++)await new Promise(z=>setTimeout(z,50))", 40)
        val jl = js("return JSON.stringify(app.song.tracks[1].clips.map(c=>[c.start,c.len]))"); log("join $jl"); assertEquals("[[0,${got.getLong("frames")}]]", jl)
        js("const [t,c]=clipNow();repeatClip(app.song,t,c,3,beatF());commit()"); assertEquals(3, (js("return app.song.tracks[1].clips.length") as Number).toInt()); js("travel(-1)")
        js("app.song.marks=[{t:0,name:'전주'},{t:192000,name:'1절'},{t:400000,name:'후렴'}];commit();setPos(150000);selectClip(app.song.tracks[1].clips[0].id)"); shot("marks"); js("markSheet()"); shot("mark-sheet"); js("closeSheet();selectClip(0)")
        val mk = at("xOf(192000)+14", "RH+12"); dev.click(mk.first, mk.second); Thread.sleep(400); soft("표시를 눌러 가기", (js("return app.pos") as Number).toLong() == 192000L); js("setPos(0)"); holds(); gaps(); names(); youtube(id)

        // 이펙트와 오래 걸리는 처리. 실제 소리가 있는 반주 트랙에 건다
        js("app.sel=app.song.tracks[1].id;renderHeads();openFx()"); shot("fx")
        // 이펙트 115: 그림을 누르면 지금 걸린 것 뒤에 더해지고, 다시 누르면 빠진다
        js("[...document.querySelectorAll('.sw2 button')][1].click()"); Thread.sleep(400); shot("fx-all"); js("const t=cur();t.chain=[];document.querySelectorAll('.fxgrid .pic')[0].click();document.querySelectorAll('.fxgrid .pic')[2].click()"); soft("이펙트 더하기", js("return cur().chain.length===2&&document.querySelectorAll('.fxgrid .pic.on').length===2") == true); shot("fx-all-on")
        js("document.querySelectorAll('.fxgrid .pic')[0].click();if(app.playing)togglePlay()"); soft("이펙트 빼기", js("return cur().chain.length===1") == true); js("FXP.view='sets';openFx(1)")
        val broken = js("await Promise.all([...PRESETS.map(presetImg),...FXS.map(f=>'img/fx/'+f.id+'.webp'),...Array.from({length:12},(_,i)=>'img/song'+(i+1)+'.webp')].map(u=>new Promise(z=>{const i=new Image();i.onload=()=>z(0);i.onerror=()=>z(u);i.src=u}))).then(l=>window.__b=l.filter(Boolean).join());return __b"); soft("안 열리는 그림 $broken", broken == "")
        // 추천 묶음을 하나씩 걸어 틀어 보고, 소리가 나는지와 끊기지 않는지 본다
        js("setPos(0);startPlay(0)")
        for (i in 0 until (js("return PRESETS.length") as Number).toInt()) {
            js("const p=PRESETS[$i],t=cur();t.chain=chainFrom(app.song,p.c);t.pid=p.id;t.preset=p.name;commit();setPos(0);if(!app.playing)startPlay(0);window.__pk=0;const z=performance.now();while(performance.now()-z<700){__pk=Math.max(__pk,+Nat.status().split(',')[4]);await new Promise(q=>setTimeout(q,60))}")
            val pk = (js("return __pk") as Number).toDouble(); soft("묶음 ${js("return PRESETS[$i].name")} 소리 크기 $pk", pk > 0.01 && pk <= 1.0)
        }
        log("presets ${js("return Nat.info()")}"); js("if(app.playing)togglePlay();openFx(1)")
        js("applyPreset(PRESETS.find(p=>p.id==='p-church'))"); Thread.sleep(700); shot("fx-church"); js("if(app.playing)togglePlay();FXP.cur=cur().chain[1].u;openEditor()"); shot("fx-edit")
        js("addFxSheet()"); shot("fx-add"); js("document.querySelectorAll('.jump .chip')[6].click()"); shot("fx-add-jump"); js("closeSheet();irSheet(cur(),cur().chain[1])"); shot("fx-space"); js("closeSheet();addFx('eq8');openEditor()"); shot("fx-eq8"); js("closePanel()")
        js("closeSheet();const t=cur();t.clean={on:true,mode:0,amount:.7};t.tune={on:true,key:9,scale:1,amount:1,robot:false};commit(1);if(!(await runNeeds()))throw new Error('처리 실패')", 120)
        assertEquals(2, (js("return Object.keys(app.song.proc).length") as Number).toInt())
        js("const [t,c]=[app.song.tracks[1],app.song.tracks[1].clips[0]];selectClip(c.id);await applySpeed(false,t,c,1.25,2,true)", 120); shot("clip")
        assertEquals(12.0 * 48000 / 1.25, (js("return app.song.tracks[1].clips[0].len") as Number).toDouble(), 4000.0)
        js("travel(-1);travel(1)")
        js("trackSheet()"); shot("track"); js("document.querySelector('.flip .btn').click()"); soft("트랙 끄기", js("const r=cur().mute;document.querySelector('.flip .btn').click();return r&&!cur().mute") == true); js("recSheet()"); shot("rec-settings"); js("calSheet()"); shot("calibrate"); js("closeSheet();setTab('setup')"); ears(); shot("setup"); js("setTab('words')"); shot("words"); js("setTab('track');exportSheet()"); shot("export"); js("closeSheet();setMode('auto')"); shot("volume-line"); js("setMode('')")
        js("openTuner();await new Promise(z=>setTimeout(z,1500))"); shot("tuner"); log("tuner ${js("return Nat.tuner()")} inputs ${js("return Nat.inputs()")}"); js("closeSheet()")
        // 빠른 소리 길이 막힌 폰: 다음 길로 넘어가 재생과 마이크가 그대로 되는지, 모두 막히면 다시 켜기가 나오는지 본다
        for (n in 1..3) {
            Native.block(n); val e = Native.open(true, 0, 0, false); Thread.sleep(700); val i = Native.info(); log("way $n [$e] $i"); assertEquals("", e)
            js("app.pos=0;startPlay(0);await new Promise(z=>setTimeout(z,900))"); soft("소리 길 $n 에서 재생이 안 됨", (js("const p=app.pos;Nat.stop();stopped();return p") as Number).toDouble() > 9600)
        }
        Native.block(4); js("openTuner();await new Promise(z=>setTimeout(z,1200))"); shot("tuner-fail"); soft("다시 켜기가 안 보임", js("const b=[...document.querySelectorAll('.tuner .btn')][0];return !b.hidden") == true)
        Native.block(0); js("document.querySelector('.tuner .btn').click();await new Promise(z=>setTimeout(z,1200))"); soft("다시 켜기가 안 됨", js("return document.querySelector('.tuner .btn').hidden") == true); js("closeSheet()")
        // 드럼 머신: 만들고, 빠르기를 바꾸면 길이가 따라 바뀐다
        js("await openDrum()", 30); Thread.sleep(300); soft("드럼 추천 리듬이 안 보임", js("return document.querySelector('.p-drum .chips').offsetHeight>30") == true); shot("drum")
        val d1 = (js("return app.song.srcs[drumSrc(cur())].frames") as Number).toDouble(); js("closePanel();if(app.playing)togglePlay();app.song.bpm=app.song.bpm*2;await tempoDone()", 30)
        val d2 = (js("return app.song.srcs[drumSrc(cur())].frames") as Number).toDouble(); log("drum $d1 -> $d2"); soft("드럼 길이 $d1 $d2", kotlin.math.abs(d1 / d2 - 2) < 0.01); js("travel(-1)")
        // 자동으로 음량 맞추기, 믹서, 트랙 지우기
        js("toggleMixer(true)"); shot("mixer"); js("await autoLevel()", 40); log("levels ${js("return JSON.stringify(app.song.tracks.map(t=>[t.name,t.vol]))")}"); shot("mixer-auto"); js("masterSheet()"); shot("master"); js("closeSheet();if(app.playing)togglePlay();toggleMixer(false)")
        val tn = (js("return app.song.tracks.length") as Number).toInt(); js("removeTrack(app.song.tracks[app.song.tracks.length-1])"); assertEquals(tn - 1, (js("return app.song.tracks.length") as Number).toInt()); shot("deleted"); js("travel(-1)"); assertEquals(tn, (js("return app.song.tracks.length") as Number).toInt()); js("removeTrack(app.song.tracks[app.song.tracks.length-1])")
        // 울림 파일 불러오기
        val irf = File(ctx.cacheDir, "myroom.wav"); wav(irf, 44100, 1, 2); val iri = act.importIr(listOf(Uri.fromFile(irf))).getJSONObject(0); log("ir $iri"); assertTrue(iri.has("file"))
        js("const x=newFx(app.song,'space',{},'${iri.getString("file")}','myroom');app.song.tracks[1].chain.push(x);commit()")

        // 저장하고 다시 풀어 본다
        for ((f, m) in listOf("mp3" to "audio/mpeg", "m4a" to "audio/mp4", "wav24" to "audio/x-wav")) {
            val r = JSONObject((js("return JSON.stringify(await call('export',JSON.stringify({format:'$f',kbps:192,name:'가상 폰 시험 $f',state:stateText(app.song,dir,null,irDir)})))", 90)) as String)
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

        // 첫 버전(1.0.10)에서 만든 곡 열기
        val old = act.songs.newOld(id); js("closeSong();await openSong('$old')"); assertEquals("cut,eq,deess,comp,echo,verb", js("return app.song.tracks[0].chain.map(x=>x.id).join()")); js("setPos(0);startPlay(0);let m=0;for(let i=0;i<40;i++){m=Math.max(m,meters.now||0);await new Promise(z=>setTimeout(z,50))};window.__m=m"); log("old song level ${js("return __m")}"); assertEquals(true, js("return __m>0.02")); shot("old-song"); js("togglePlay();closeSong()"); js("await openSong('$id')")
        js("closeSong()"); shot("home-list"); js("document.querySelector('.shelf').scrollIntoView({block:'center'})"); Thread.sleep(400); hold(mid(".shelf button"), mid(".shelf button")); shot("hold-song"); soft("곡 그림 꾹", js("return !app.song&&/곡 지우기/.test(document.querySelector('.sheet').textContent)") == true); js("closeSheet()"); Thread.sleep(400); js("homeAll=true;showHome()"); shot("home-all"); js("homeAll=false;showHome();openMetronome()"); shot("metronome"); js("closeSheet()")
        // 눕혀서 화면마다
        js("await openSong(app.id)"); dev.setOrientationLeft(); Thread.sleep(1500); js("app.song.marks=app.song.marks.length?app.song.marks:[{id:app.song.nextId++,t:0,name:'전주'}];commit()"); shot("land-edit")
        log("landscape ${js("return innerWidth+'x'+innerHeight+' rows '+((TL.h-RULER)/ROW).toFixed(2)+' rec '+document.getElementById('rec').getBoundingClientRect().right")}")
        soft("눕힌 화면 트랙 수", js("return (TL.h-RULER)/ROW>2.5") == true); soft("눕힌 화면 단추 자리", js("return [...document.querySelectorAll('#bottom button,#editTop button')].filter(b=>b.offsetWidth).every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1})") == true)
        soft("눕힌 화면 단추 겹침", js("const b=[...document.querySelectorAll('#bottom button,#editTop button')].filter(x=>x.offsetWidth).map(x=>x.getBoundingClientRect());return b.every((p,i)=>b.every((q,k)=>k<=i||p.right<=q.left+1||q.right<=p.left+1||p.bottom<=q.top+1||q.bottom<=p.top+1))") == true)
        js("const t=app.song.tracks[1];app.sel=t.id;setPos(48000);selectClip(t.clips[0].id);renderHeads()"); shot("land-clip"); js("document.querySelector('#ctool > button').click()"); shot("land-menu"); js("closeMenu();setMode('stretch')"); shot("land-stretch"); js("setMode('');speedSheet(...clipNow(),false,'speed')"); Thread.sleep(400); at("document.querySelector('.typed input').getBoundingClientRect().left-r.left+16", "document.querySelector('.typed input').getBoundingClientRect().top-r.top+20").let { dev.click(it.first, it.second) }; Thread.sleep(1500); shot("land-speed"); js("document.activeElement.blur();closeSheet();selectClip(0)")
        js("FXP.tab='flute';openFx()"); shot("land-fx"); js("applyPreset(PRESETS.find(p=>p.id==='f-duo'))"); Thread.sleep(500); js("if(app.playing)togglePlay();FXP.cur=cur().chain[1].u;openEditor()"); shot("land-fx-edit"); js("addFxSheet();document.querySelectorAll('.jump .chip')[2].click()"); shot("land-fx-add"); js("closeSheet();FXP.cur='tune';openEditor()"); shot("land-tune"); js("closePanel()")
        js("startMulti(app.song.tracks[1].clips[0].id)"); shot("land-multi"); js("setMode('')"); js("toggleMixer(true)"); shot("land-mixer"); hold(mid(".mx img", 0), mid(".mx img", 1), "land-hold-mixer"); js("travel(-1)"); js("toggleMixer(false);setTab('setup')"); shot("land-setup"); js("setTab('words')"); shot("land-words"); js("setTab('track');markSheet()"); shot("land-marks"); js("closeSheet();exportSheet()"); shot("land-export"); js("closeSheet();app.song.cover.shape='wide';await coverSheet()"); shot("land-cover"); js("closeSheet();recSheet()"); shot("land-rec-settings"); js("closeSheet();openTuner()"); Thread.sleep(600); shot("land-tuner"); js("closeSheet();setMode('auto')"); shot("land-volume"); js("setMode('')")
        js("await openDrum()"); shot("land-drum"); js("closePanel();closeSong()"); shot("land-home"); js("homeAll=true;showHome()"); shot("land-home-all"); js("homeAll=false;showHome()")
        dev.setOrientationNatural(); Thread.sleep(1200); js("await openSong(app.id)"); shot("back-upright")
        js("FXP.tab='flute';openFx()"); shot("fx-flute"); js("cur().chain=[];addFx('harmony');addFx('slicer');FXP.cur=cur().chain[0].u;openEditor()"); shot("fx-harmony"); val k0 = at("document.querySelector('.dial').getBoundingClientRect().left-r.left+36", "document.querySelector('.dial').getBoundingClientRect().top-r.top+36"); val v0 = js("return JSON.stringify(cur().chain[0].v)"); dev.swipe(k0.first, k0.second, k0.first, k0.second - 160, 30); Thread.sleep(400); val v1 = js("return JSON.stringify(cur().chain[0].v)"); log("dial $v0 -> $v1"); soft("손잡이 돌리기", v0 != v1); shot("fx-dial"); js("FXP.cur=cur().chain[1].u;openEditor()"); shot("fx-slicer"); js("closePanel()")
        assertEquals("[]", js("return JSON.stringify(window.__err)"))
        assertTrue("틀린 것: $bad", bad.isEmpty())
    }

    /** 첫 버전이 저장하던 모양 그대로의 곡 */
    private fun Songs.newOld(from: String): String {
        val id = Songs.newId("s"); val f = audio(id, "r1.wav"); f.parentFile!!.mkdirs(); wav(f, 48000, 1, 6)
        val fx = """{"cut":{"on":true,"hpf":90},"eq":{"on":true,"low":0,"lmid":-3,"mid":2,"high":4.5},"comp":{"on":true,"comp":0.55},"deess":{"on":true,"deess":0.5},"echo":{"on":true,"echo":0.14,"echoBeat":1,"echoFb":0.3},"verb":{"on":true,"verb":0.38,"verbSize":0.75,"verbTone":0.55}}"""
        save(id, """{"v":1,"name":"첫 버전 곡","updated":1,"length":288000,"bpm":100,"beats":4,"nextId":5,"srcs":{"r1.wav":{"frames":288000,"ch":1,"name":"목소리"}},"proc":{},"master":{"preset":"고르게","amount":1,"vol":1},"pending":null,"tracks":[{"id":1,"name":"목소리","color":0,"vol":1,"pan":0,"mute":false,"solo":false,"preset":"발라드","fx":$fx,"clean":null,"tune":null,"autos":[],"clips":[{"id":2,"src":"r1.wav","start":0,"off":0,"len":288000,"gain":1,"fi":0,"fo":0}]}]}""")
        return id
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
