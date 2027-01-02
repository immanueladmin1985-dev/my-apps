package kr.immanuel.gagyebu.alert

import android.app.Activity
import android.app.AlertDialog
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Intent
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.concurrent.thread

/** 켜야 할 것 세 가지와 지금 상태만 보여 준다. 내역은 가계부에서 본다. */
class MainActivity : Activity() {
    private val box by lazy { Box(this) }
    private lateinit var root: LinearLayout
    private fun dp(n: Int) = (n * resources.displayMetrics.density).toInt()

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(24), dp(20), dp(32)) }
        setContentView(ScrollView(this).apply { fitsSystemWindows = true; isFillViewport = true; addView(root) })
        if (b == null) handle(intent)
    }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); handle(i) }
    override fun onResume() { super.onResume(); draw(); if (box.linked && box.waiting() > 0) thread { box.flush(); runOnUiThread { draw() } } }

    private fun listening() = if (Build.VERSION.SDK_INT >= 27) getSystemService(NotificationManager::class.java).isNotificationListenerAccessGranted(ComponentName(this, AlertService::class.java))
        else (Settings.Secure.getString(contentResolver, "enabled_notification_listeners") ?: "").contains(packageName)
    private fun free() = getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(packageName)

    /* ---------- 연결: 가계부 설정의 단추가 주소와 비밀키를 넘긴다. 다른 사이트가 몰래 바꾸지 못하게 한 번 묻는다 ---------- */
    private fun handle(i: Intent?) {
        val u = i?.data ?: return
        if (i.action != Intent.ACTION_VIEW || u.scheme != "gagyebu-alert" || i.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
        setIntent(Intent(this, MainActivity::class.java))
        val url = u.getQueryParameter("u").orEmpty(); val key = u.getQueryParameter("k").orEmpty()
        if (u.host != "link" || !Filter.okUrl(url, BuildConfig.DEBUG) || !Filter.okKey(key)) { say("가계부 설정에서 다시 연결해 주세요"); return }
        val other = box.url.isNotEmpty() && box.url != url
        AlertDialog.Builder(this).setTitle("가계부와 연결할까요?")
            .setMessage(keep(if (other) "지금 연결된 곳과 다른 곳입니다. 가계부의 주소를 새로 만드신 것이 아니면 취소해 주세요." else "방금 가계부에서 ‘연결하기’를 누르셨으면 연결을 눌러 주세요."))
            .setNegativeButton("취소", null).setPositiveButton("연결") { _, _ -> link(url, key) }.show()
    }
    private fun link(url: String, key: String) {
        box.p.edit().putString("url", url).putString("key", key).putBoolean("refused", false).commit(); draw()
        thread { val ok = box.test(); if (ok) box.flush(); runOnUiThread { say(if (ok) "가계부와 연결했습니다" else "연결 시험이 안 됐습니다. 인터넷을 확인해 주세요"); draw() } }
    }

    /* ---------- 화면 ---------- */
    private fun draw() {
        root.removeAllViews(); val on = listening(); val link = box.linked; val free = free()
        text("가계부 카드 알림", 24, R.color.tx, true)
        text(when { !on || !link -> "아래 두 가지를 켜면 카드 알림이 가계부에 저절로 적힙니다."; else -> "카드 알림을 기다리고 있습니다. 이 화면은 닫으셔도 됩니다." }, 16, R.color.tx2, false, 8)
        step("알림 읽기", if (on) "켜짐" else "꺼짐", on, "문자와 카톡에 온 카드 승인과 취소 알림만 고릅니다. 인증번호와 대화는 보내지 않습니다.")
        if (!on) {
            button("알림 읽기 켜기", true) { go(if (Build.VERSION.SDK_INT >= 30) Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, ComponentName(this, AlertService::class.java).flattenToString()) else Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) }
            if (Build.VERSION.SDK_INT >= 33) { text("‘제한된 설정’이라고 나오면 앱 정보를 열고, 오른쪽 위 점 세 개에서 ‘제한된 설정 허용’을 먼저 눌러 주세요.", 14, R.color.tx2, false, 8); button("앱 정보 열기", false) { go(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))) } }
        }
        step("가계부 연결", if (link) "됨" else if (box.p.getBoolean("refused", false)) "끊김" else "안 됨", link, if (link) "카드 알림이 오면 바로 가계부로 보냅니다." else "가계부의 설정에서 ‘이 폰의 카드 알림’을 열고 ‘연결하기’를 눌러 주세요.")
        button("가계부 열기", !link && on) { go(Intent(Intent.ACTION_VIEW, Uri.parse(if (link) HOME else "$HOME#link"))) }
        step("배터리 제한 없음", if (free) "켜짐" else "꺼짐", free, "폰이 이 앱을 쉬게 하면 알림을 놓칠 수 있습니다. 배터리는 거의 쓰지 않습니다.")
        if (!free) button("배터리 제한 풀기", false) { go(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName"))) }
        rule(); val w = box.waiting()
        row("마지막 카드 알림", day(box.p.getLong("last", 0))); row("가계부에 보낸 것", "${box.p.getInt("n", 0)}건"); row("보내기를 기다리는 것", "${w}건")
        if (w > 0 && link) button("지금 보내기", false) { thread { val ok = box.flush(); runOnUiThread { say(if (ok) "모두 보냈습니다" else "아직 보내지 못했습니다. 인터넷을 확인해 주세요"); draw() } } }
        text("버전 ${BuildConfig.VERSION_NAME}", 13, R.color.tx2, false, 24)
    }
    private fun day(t: Long) = if (t == 0L) "아직 없음" else SimpleDateFormat("M월 d일 HH:mm", Locale.KOREA).format(Date(t))
    private fun add(v: View, top: Int = 0) = root.addView(v, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(top) })
    private fun tv(s: String, size: Int, color: Int, bold: Boolean) = TextView(this).apply { text = s; textSize = size.toFloat(); setTextColor(getColor(color)); setLineSpacing(0f, 1.25f); if (bold) setTypeface(typeface, Typeface.BOLD) }
    private fun text(s: String, size: Int, color: Int, bold: Boolean, top: Int = 0) = add(tv(if (bold) s else keep(s), size, color, bold), top)
    /** 낱말 가운데서 줄이 바뀌지 않게 글자 사이에 보이지 않는 이음표를 넣는다 */
    private fun keep(s: String) = s.replace(Regex("(?<=\\S)(?=\\S)"), "\u2060")
    private fun rule() = root.addView(View(this).apply { setBackgroundColor(getColor(R.color.line)) }, LinearLayout.LayoutParams(-1, dp(1)).apply { topMargin = dp(20) })
    private fun row(a: String, b: String, bold: Boolean = false, color: Int = R.color.tx, top: Int = 12) = add(LinearLayout(this).apply { addView(tv(a, if (bold) 18 else 16, R.color.tx, bold), LinearLayout.LayoutParams(0, -2, 1f)); addView(tv(b, 16, color, true)) }, top)
    private fun step(a: String, state: String, ok: Boolean, sub: String) { rule(); row(a, state, true, if (ok) R.color.ac else R.color.warn, 16); text(sub, 15, R.color.tx2, false, 4) }
    private fun button(s: String, main: Boolean, f: () -> Unit) = root.addView(Button(this).apply {
        text = s; textSize = 16f; isAllCaps = false; maxLines = 1; stateListAnimator = null; setTypeface(typeface, Typeface.BOLD); setTextColor(getColor(if (main) R.color.on_ac else R.color.tx))
        background = GradientDrawable().apply { cornerRadius = dp(10).toFloat(); if (main) setColor(getColor(R.color.ac)) else setStroke(dp(1), getColor(R.color.line)) }; setOnClickListener { f() }
    }, LinearLayout.LayoutParams(-1, dp(52)).apply { topMargin = dp(12) })
    private fun say(s: String) = Toast.makeText(this, s, Toast.LENGTH_LONG).show()
    private fun go(i: Intent) { try { startActivity(i) } catch (e: Exception) { say("이 화면을 열지 못했습니다") } }

    companion object { const val HOME = "https://immanueladmin1985-dev.github.io/my-apps/gagyebu/" }
}
