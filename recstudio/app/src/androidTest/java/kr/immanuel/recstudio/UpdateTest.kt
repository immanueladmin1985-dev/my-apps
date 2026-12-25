package kr.immanuel.recstudio

import android.content.Intent
import android.os.SystemClock
import android.util.Log
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * 앱 안에서 새 버전으로 바꾸는 길을 끝까지 가 본다. tools/update-test.sh 가 순서대로 부른다.
 * before: 곡을 만들고, 언제 알리는지와 처음 한 번 허용하는 안내를 본다.
 * during: 망가진 파일과 남이 서명한 파일을 거르는지 본 뒤, 진짜 새 버전을 받아 설치한다(설치되며 이 시험도 꺼진다).
 * after: 새 버전에서 곡과 설정이 그대로인지 본다.
 */
@RunWith(AndroidJUnit4::class)
class UpdateTest {
    private val ins = InstrumentationRegistry.getInstrumentation()
    private val ctx = ins.targetContext
    private val dev = UiDevice.getInstance(ins)
    private val args = InstrumentationRegistry.getArguments()
    private lateinit var act: MainActivity
    private fun log(s: String) { Log.i("FLOW", s) }
    private fun raw(js: String): String {
        val l = CountDownLatch(1); var r = ""
        ins.runOnMainSync { act.web.evaluateJavascript(js) { r = it ?: ""; l.countDown() } }
        assertTrue("화면이 답하지 않음: $js", l.await(20, TimeUnit.SECONDS)); return r
    }
    private fun waitFor(what: String, sec: Int = 30) {
        val end = SystemClock.elapsedRealtime() + sec * 1000
        while (SystemClock.elapsedRealtime() < end) { if (raw("!!($what)") == "true") return; Thread.sleep(150) }
        error("기다려도 안 됨: $what / 화면: " + raw("document.body.innerText.slice(0,300)"))
    }
    private fun shot(n: String) { Thread.sleep(900); dev.takeScreenshot(File(File(ctx.getExternalFilesDir(null), "shots").apply { mkdirs() }, "u-$n.png")) }
    private fun start() {
        act = ins.startActivitySync(Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        for (i in 0..100) { if (raw("typeof app==='object'&&!!app.set") == "true") break; Thread.sleep(100) }
        raw("window.__err=[];window.addEventListener('error',e=>__err.push(e.message));window.addEventListener('unhandledrejection',e=>__err.push('rej '+e.reason));0")
    }
    private fun base(dir: String) = ctx.getSharedPreferences("app", 0).edit().putString("updateBase", args.getString("base") + dir).commit()
    private fun press(text: String) = raw("(()=>{const b=[...document.querySelectorAll('.upd button')].find(b=>b.textContent==='$text');b.click();return 1})()")

    @Test fun before() {
        base("none/"); start()
        // 인터넷이 안 되거나 표가 없으면 조용히 넘어간다
        waitFor("UPD.at>0&&!UPD.on"); assertEquals("false", raw("!!sheetOff||!!document.querySelector('.toast')"))
        raw("checkUpdate(true);0"); waitFor("document.querySelector('.toast.err')"); shot("no-net")
        // 새 버전에서 그대로인지 볼 곡과 설정
        raw("(async()=>{await createSong('업데이트 전에 만든 곡');await openDrum();app.song.lyrics='그대로 있어야 하는 글';prefSet('keep','남아라');saveNow();window.__ready=1})().catch(e=>__err.push(''+e));0")
        waitFor("window.__ready")
        val files = raw("Nat.list()"); log("songs before $files")
        // 곡을 열어 둔 동안에는 알리지 않고, 처음 화면으로 돌아오면 알린다
        base("good/"); raw("checkUpdate();0"); waitFor("UPD.v&&!UPD.on"); Thread.sleep(900); assertEquals("false", raw("!!sheetOff"))
        raw("closeSong();0"); waitFor("document.querySelector('.upd .pri')"); shot("offer")
        press("나중에"); Thread.sleep(300); assertEquals("false", raw("!!sheetOff")); raw("showHome();0"); Thread.sleep(1200); assertEquals("나중에를 누르면 다시 조르지 않는다", "false", raw("!!sheetOff"))
        raw("settingsSheet();0"); Thread.sleep(300); shot("settings"); raw("[...document.querySelectorAll('.rowbtn')].find(b=>/새 버전 받기/.test(b.textContent)).click();0")
        // 처음 한 번 허용하기
        waitFor("document.querySelector('.upd .pri')"); press("업데이트"); waitFor("/허용/.test(document.querySelector('.upd').textContent)"); shot("ask")
        press("허용하러 가기"); assertTrue("허용 화면이 안 열림", dev.wait(Until.gone(By.pkg(ctx.packageName).depth(0)), 8000)); shot("allow-page"); dev.pressBack(); Thread.sleep(800)
        assertTrue("허용 안 하고 돌아오면 안내가 그대로", raw("/허용/.test(document.querySelector('.upd').textContent)") == "true")
        assertEquals("[]", raw("JSON.stringify(window.__err)").trim('"'))
    }

    @Test fun during() {
        base("none/"); start(); waitFor("UPD.at>0&&!UPD.on"); assertTrue("설치 허용이 안 됨", ctx.packageManager.canRequestPackageInstalls())
        // 망가진 파일, 남이 서명한 파일, 다른 앱은 설치로 넘기지 않는다
        for (d in listOf("broken", "stranger", "other")) {
            raw("closeSheet();prefSet('updLater',null);0"); base("$d/"); raw("checkUpdate(true);0"); waitFor("UPD.v&&!UPD.on&&document.querySelector('.upd .two .pri')"); press("업데이트"); if (d == "broken") { Thread.sleep(120); dev.takeScreenshot(File(File(ctx.getExternalFilesDir(null), "shots").apply { mkdirs() }, "u-getting.png")) }
            waitFor("/받지 못했습니다/.test(document.querySelector('.upd').textContent)", 60); log("refused $d: " + raw("document.querySelector('.upd').innerText")); if (d == "stranger") shot("refused")
            assertEquals(ctx.packageName, dev.currentPackageName); assertEquals("0", File(ctx.filesDir, "update").listFiles().orEmpty().size.toString())
        }
        assertEquals("[]", raw("JSON.stringify(window.__err)").trim('"'))
        // 진짜 새 버전
        // 허용을 켜는 동안 폰이 앱을 껐다 켠 것처럼: 처음 화면에서 저절로 이어 받는다
        raw("closeSheet();0"); base("good/"); raw("prefSet('updGo',${args.getString("new")});checkUpdate();0"); waitFor("/받는 중|확인하는 중|받았습니다/.test((document.querySelector('.upd')||{}).textContent)")
        assertTrue("설치 화면이 안 열림", dev.wait(Until.hasObject(By.pkg(java.util.regex.Pattern.compile(".*packageinstaller.*"))), 60000)); shot("install"); log("installer open")
        val ok = dev.wait(Until.findObject(By.text(java.util.regex.Pattern.compile("(?i)update|업데이트|install|설치"))), 10000); log("press ${ok?.text}"); ok.click()
        // 설치되면 이 시험도 함께 꺼진다
        Thread.sleep(60000); error("설치가 끝나지 않음")
    }

    /** 화면 없이 받기와 거르기, 설치 화면만 본다. 웹 화면이 너무 옛것이라 앱 화면이 안 뜨는 옛 안드로이드용 */
    @Test fun engine() {
        act = ins.startActivitySync(Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        assertTrue("설치 허용이 안 됨", act.update.allowed())
        base("none/"); assertTrue(runCatching { act.update.look() }.exceptionOrNull() is java.io.IOException)
        for (d in listOf("broken", "stranger", "other")) {
            base("$d/"); val e = runCatching { act.update.fetch(act.update.look()!!) {} }.exceptionOrNull(); log("refused $d: ${e?.message}"); assertTrue("거르지 못함: $d", e is IllegalStateException)
            assertTrue(File(ctx.filesDir, "update").listFiles().orEmpty().isEmpty())
        }
        base("good/"); var p = 0; act.update.fetch(act.update.look()!!) { p = it }; assertEquals(100, p)
        ins.runOnMainSync { act.update.install() }
        assertTrue("설치 화면이 안 열림", dev.wait(Until.hasObject(By.pkg(java.util.regex.Pattern.compile(".*packageinstaller.*"))), 60000)); shot("install")
        val ok = dev.wait(Until.findObject(By.text(java.util.regex.Pattern.compile("(?i)update|업데이트|install|설치"))), 10000); log("press ${ok?.text}"); ok.click()
        Thread.sleep(60000); error("설치가 끝나지 않음")
    }

    @Test fun after() {
        val was = args.getString("was")!!.toInt(); log("now ${BuildConfig.VERSION_CODE} was $was")
        assertTrue("버전이 그대로", ctx.packageManager.getPackageInfo(ctx.packageName, 0).longVersionCode > was)
        start(); val l = raw("Nat.list()"); log("songs after $l")
        Thread.sleep(1500)
        raw("document.querySelector('.hero').click();0"); waitFor("app.song"); Thread.sleep(2500); shot("opened")
        val info = { raw("(()=>{return JSON.stringify({err:window.__err,dirty:TL.dirty,w:TL.w,h:TL.h,cw:$('tl').width,vis:document.visibilityState,raf:window.__raf||0,clips:app.song.tracks.map(t=>t.clips.length),parts:Object.keys(PARTS).map(k=>k+PARTS[k].complete+PARTS[k].naturalWidth)})})()") }
        raw("window.__raf=0;(function f(){__raf++;requestAnimationFrame(f)})();0"); log("draw " + info())
        assertEquals("\"업데이트 전에 만든 곡\"", raw("app.song.name")); assertEquals("\"그대로 있어야 하는 글\"", raw("app.song.lyrics")); assertEquals("\"남아라\"", raw("prefGet('keep','')"))
        val dir = File(JSONObject("{\"v\":" + raw("Nat.audioPath(app.id)") + "}").getString("v")); assertTrue("소리 파일이 없어짐", dir.listFiles().orEmpty().any { it.length() > 10000 })
        // 트랙과 소리 조각이 실제로 그려지는지 화면 사진의 점으로 본다. 그림을 얹은 캔버스는 웹에서 점을 읽을 수 없다
        val t0 = SystemClock.elapsedRealtime(); var colors = 0
        while (SystemClock.elapsedRealtime() - t0 < 40000) {
            val b = ins.uiAutomation.takeScreenshot().copy(android.graphics.Bitmap.Config.ARGB_8888, false); val set = HashSet<Int>()
            for (y in b.height * 15 / 100 until b.height * 33 / 100 step 7) for (x in b.width / 5 until b.width * 95 / 100 step 7) set.add(b.getPixel(x, y))
            colors = set.size; if (colors > 20) break; Thread.sleep(500)
        }
        log("track drawn after ${SystemClock.elapsedRealtime() - t0}ms colors $colors " + info()); shot("after"); assertTrue("트랙이 그려지지 않음 $colors", colors > 20)
        raw("startPlay(0);0"); waitFor("app.pos>24000"); raw("togglePlay();0")
        // 이제 가장 새 버전이고, 받아 둔 설치 파일은 치워졌다
        raw("closeSong();checkUpdate(true);0"); waitFor("/가장 새 버전/.test((document.querySelector('.toast')||{}).textContent)"); shot("latest")
        assertEquals("0", File(ctx.filesDir, "update").listFiles().orEmpty().size.toString())
    }
}
