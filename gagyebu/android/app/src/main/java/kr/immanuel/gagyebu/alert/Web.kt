package kr.immanuel.gagyebu.alert

import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.net.Uri
import android.webkit.JsPromptResult
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import org.json.JSONArray
import org.json.JSONObject

/** 가계부 화면(웹)을 여는 WebView 와, 화면이 앱을 부르는 길. 가계부 주소에서 부른 것만 받는다. */
object Web {
    const val HOME = BuildConfig.HOME
    private val site = Uri.parse(HOME)
    fun ours(u: String?): Boolean { val x = Uri.parse(u ?: return false); return x.scheme == site.scheme && x.authority == site.authority && (x.path ?: "").startsWith(site.path!!) }

    @SuppressLint("SetJavaScriptEnabled")
    fun make(c: Context): WebView = WebView(c).apply {
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true)
        setBackgroundColor(c.getColor(R.color.bg))
        settings.apply {
            javaScriptEnabled = true; domStorageEnabled = true; allowFileAccess = false; allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW; textZoom = 100; setSupportMultipleWindows(false)
            userAgentString = "$userAgentString GagyebuApp/${BuildConfig.VERSION_NAME}"
        }
    }

    /** 화면의 Native.call(이름, 값) 은 prompt('gagyebu:이름', 값) 으로 온다. 답은 JSON 글. */
    open class Chrome(private val run: (String, String) -> JSONObject?) : WebChromeClient() {
        override fun onJsPrompt(v: WebView, url: String?, msg: String?, value: String?, r: JsPromptResult): Boolean {
            if (msg == null || !msg.startsWith("gagyebu:") || !ours(url)) { r.cancel(); return true }
            r.confirm(try { (run(msg.substring(8), value.orEmpty()) ?: JSONObject()).toString() } catch (e: Exception) { "{}" }); return true
        }
    }

    fun tell(v: WebView, name: String, data: String) = v.evaluateJavascript("window.onNative&&onNative(${JSONObject.quote(name)},$data)", null)
    fun copy(c: Context, s: String) = c.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("가계부", s))
    fun list(a: JSONArray) = (0 until a.length()).map { a.getJSONObject(it) }
}
