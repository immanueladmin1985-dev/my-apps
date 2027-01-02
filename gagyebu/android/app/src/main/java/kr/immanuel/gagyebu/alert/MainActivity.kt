package kr.immanuel.gagyebu.alert

import android.Manifest
import android.app.Activity
import android.app.NotificationManager
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONArray
import org.json.JSONObject
import java.lang.ref.WeakReference
import java.security.SecureRandom
import kotlin.concurrent.thread

/** 가계부 화면. 카드 알림을 켜고 끄는 것도 이 화면의 설정 안에 있다. */
class MainActivity : Activity() {
    private val box by lazy { Box(this) }
    private lateinit var root: FrameLayout
    private lateinit var web: WebView
    private var broken: View? = null
    private var picked: ValueCallback<Array<Uri>>? = null
    private var saving: String? = null
    private var token: String? = null
    private var ready = false
    private fun dp(n: Int) = (n * resources.displayMetrics.density).toInt()

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        root = FrameLayout(this).apply { fitsSystemWindows = true }; setContentView(root)
        live = WeakReference(this)
        open(); handle(intent)
        // 1.0 에서 연결해 둔 폰은 그대로 이어서 보낸다
        if (box.linked && box.waiting() > 0) SendJob.plan(this)
    }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); handle(i) }
    override fun onResume() { super.onResume(); showing = true; web.onResume(); tellState(); if (box.linked && box.waiting() > 0) thread { box.flush(); changed() } }
    override fun onPause() { super.onPause(); showing = false; web.onPause() }
    override fun onDestroy() { super.onDestroy(); if (live?.get() === this) live = null; web.destroy() }

    /* ---------- 화면 열기 ---------- */
    private fun open() {
        ready = false; root.removeAllViews(); broken = null
        web = Web.make(this); root.addView(web, FrameLayout.LayoutParams(-1, -1))
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                if (Web.ours(r.url.toString())) return false
                if (r.isForMainFrame && (r.url.scheme == "https" || r.url.scheme == "http")) go(Intent(Intent.ACTION_VIEW, r.url))
                return true
            }
            override fun onPageFinished(v: WebView, url: String) { if (Web.ours(url) && broken == null) { ready = true; giveToken() } }
            override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) { if (r.isForMainFrame) showBroken() }
            override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { v.destroy(); open(); return true }
        }
        web.webChromeClient = object : Web.Chrome(::run) {
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                picked?.onReceiveValue(null); picked = cb
                return try { startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK); true } catch (e: ActivityNotFoundException) { picked = null; false }
            }
        }
        web.loadUrl(Web.HOME)
    }
    private fun showBroken() {
        ready = false; if (broken != null) return
        broken = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setBackgroundColor(getColor(R.color.bg)); setPadding(dp(24), dp(24), dp(24), dp(24)); isClickable = true
            addView(TextView(context).apply { text = "가계부를 열지 못했습니다"; textSize = 22f; setTypeface(typeface, Typeface.BOLD); setTextColor(getColor(R.color.tx)); gravity = Gravity.CENTER })
            addView(TextView(context).apply { text = "인터넷을 확인하고 다시 열어 주세요."; textSize = 16f; setTextColor(getColor(R.color.tx2)); gravity = Gravity.CENTER; setPadding(0, dp(8), 0, dp(20)) })
            addView(Button(context).apply {
                text = "다시 열기"; textSize = 16f; isAllCaps = false; stateListAnimator = null; setTypeface(typeface, Typeface.BOLD); setTextColor(getColor(R.color.on_ac))
                background = GradientDrawable().apply { cornerRadius = dp(10).toFloat(); setColor(getColor(R.color.ac)) }; setOnClickListener { web.destroy(); open() }
            }, LinearLayout.LayoutParams(-1, dp(52)))
        }
        root.addView(broken, FrameLayout.LayoutParams(-1, -1))
    }
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() { if (broken == null && web.canGoBack()) web.goBack() else moveTaskToBack(true) }

    /* ---------- 화면이 부르는 것 ---------- */
    private fun run(cmd: String, data: String): JSONObject? {
        when (cmd) {
            "state" -> return state()
            "login" -> startLogin()
            "link" -> {
                val o = JSONObject(data); val url = o.getString("url"); val key = o.getString("key")
                if (!Filter.okUrl(url, BuildConfig.DEBUG) || !Filter.okKey(key)) return JSONObject().put("ok", false)
                box.p.edit().putString("url", url).putString("key", key).putBoolean("refused", false).commit()
                thread { val ok = box.test(); if (ok) box.flush(); say(if (ok) "이 폰의 카드 알림을 연결했습니다" else "연결 시험이 안 됐습니다. 인터넷을 확인하고 다시 눌러 주세요", !ok); if (!ok) box.p.edit().putBoolean("refused", true).commit(); changed() }
                return JSONObject().put("ok", true)
            }
            "unlink" -> box.p.edit().remove("url").remove("key").putBoolean("refused", false).commit()
            "listen" -> go(if (Build.VERSION.SDK_INT >= 30) Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, ComponentName(this, AlertService::class.java).flattenToString()) else Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
            "info" -> go(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
            "battery" -> go(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName")))
            "send" -> thread { val ok = box.flush(); say(if (ok) "모두 보냈습니다" else "아직 보내지 못했습니다. 인터넷을 확인해 주세요", !ok); changed() }
            "push" -> if (data == "1") askPush() else { box.p.edit().putBoolean("push", false).commit(); NoticeJob.stop(this) }
            "notices" -> Notices.take(this, JSONArray(data))
            "copy" -> Web.copy(this, data)
            "save" -> { val o = JSONObject(data); saving = o.getString("text"); try { startActivityForResult(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("text/csv").putExtra(Intent.EXTRA_TITLE, o.getString("name")), SAVE) } catch (e: ActivityNotFoundException) { say("파일을 저장할 곳을 열지 못했습니다", true) } }
        }
        return null
    }
    private fun state() = JSONObject().put("ver", BuildConfig.VERSION_NAME).put("sdk", Build.VERSION.SDK_INT).put("dark", resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES).put("listen", listening()).put("free", getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(packageName))
        .put("linked", box.linked).put("last", box.p.getLong("last", 0)).put("n", box.sent).put("waiting", box.waiting()).put("push", Notices.on(this)).put("skips", JSONArray(box.skips()))
    private fun listening() = getSystemService(NotificationManager::class.java).isNotificationListenerAccessGranted(ComponentName(this, AlertService::class.java))
    private fun tellState() { if (ready) Web.tell(web, "state", state().toString()) }
    private fun say(s: String, err: Boolean = false) = runOnUiThread { if (ready) Web.tell(web, "say", JSONObject().put("msg", s).put("err", err).toString()) }
    private fun go(i: Intent) { try { startActivity(i) } catch (e: Exception) { say("이 화면을 열지 못했습니다", true) } }

    /* ---------- 로그인: 구글은 WebView 안 로그인을 막아서, 브라우저에서 하고 표만 받아 온다 ---------- */
    private fun startLogin() {
        val n = ByteArray(16).also { SecureRandom().nextBytes(it) }.joinToString("") { "%02x".format(it) }
        box.p.edit().putString("nonce", n).putLong("nonceAt", System.currentTimeMillis()).commit()
        val i = Intent(Intent.ACTION_VIEW, Uri.parse("${Web.HOME}login.html#n=$n"))
        try { startActivity(Intent(i).setPackage("com.android.chrome")) } catch (e: ActivityNotFoundException) { go(i) }
    }
    private fun handle(i: Intent?) {
        val u = i?.data ?: return
        if (i.action != Intent.ACTION_VIEW || u.scheme != "gagyebu-alert" || u.host != "login" || i.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
        setIntent(Intent(this, MainActivity::class.java))
        val n = box.p.getString("nonce", "").orEmpty(); val t = u.getQueryParameter("t").orEmpty()
        if (n.isEmpty() || n != u.getQueryParameter("n") || System.currentTimeMillis() - box.p.getLong("nonceAt", 0) > 15 * 60_000 || t.isEmpty() || t.length > 8000) { say("로그인을 다시 눌러 주세요", true); return }
        box.p.edit().remove("nonce").remove("nonceAt").commit(); token = t; giveToken()
    }
    private fun giveToken() { val t = token ?: return; if (!ready) return; token = null; Web.tell(web, "login", JSONObject.quote(t)) }

    /* ---------- 한도와 잔액 알림 ---------- */
    private fun askPush() { if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), PUSH) else pushOn() }
    private fun pushOn() { box.p.edit().putBoolean("push", true).putBoolean("prime", true).commit(); NoticeJob.start(this); say("이 폰에 알림을 보냅니다"); tellState() }
    override fun onRequestPermissionsResult(code: Int, p: Array<out String>, r: IntArray) {
        super.onRequestPermissionsResult(code, p, r)
        if (code == PUSH) { if (r.firstOrNull() == PackageManager.PERMISSION_GRANTED) pushOn() else say("폰 설정에서 이 앱의 알림을 허용해 주세요", true) }
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(code: Int, result: Int, d: Intent?) {
        super.onActivityResult(code, result, d); val u = d?.data.takeIf { result == RESULT_OK }
        if (code == PICK) { picked?.onReceiveValue(u?.let { arrayOf(it) }); picked = null }
        if (code == SAVE) { val s = saving; saving = null; if (u != null && s != null) say(if (try { contentResolver.openOutputStream(u)!!.use { it.write(s.toByteArray()) }; true } catch (e: Exception) { false }) "내역을 파일로 저장했습니다" else "파일을 저장하지 못했습니다") }
    }

    companion object {
        private const val PICK = 1; private const val SAVE = 2; private const val PUSH = 3
        @Volatile var showing = false
        private var live: WeakReference<MainActivity>? = null
        /** 뒤에서 알림을 담거나 보낸 뒤, 열려 있는 화면의 숫자를 바꾼다 */
        fun changed() { val a = live?.get() ?: return; a.runOnUiThread { a.tellState() } }
    }
}
