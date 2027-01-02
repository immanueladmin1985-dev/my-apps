package kr.immanuel.gagyebu.alert

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONArray
import org.json.JSONObject

/** 한도와 잔액 알림. 셈은 가계부 화면(js/native.js 의 notices)이 하고, 여기서는 같은 것을 한 번만 띄운다. */
object Notices {
    private const val CH = "limit"
    fun on(c: Context) = Box(c).p.getBoolean("push", false)

    fun take(c: Context, a: JSONArray) {
        val p = Box(c).p; if (!p.getBoolean("push", false)) return
        val told = (p.getString("told", "") ?: "").split(' ').filter { it.isNotEmpty() }; val news = Web.list(a).filter { it.getString("id") !in told }
        // 켠 직후에는 이미 넘은 것을 한꺼번에 띄우지 않는다
        val quiet = p.getBoolean("prime", false)
        p.edit().putString("told", (told + news.map { it.getString("id").replace(' ', '_') }).takeLast(200).joinToString(" ")).putBoolean("prime", false).commit()
        if (!quiet) news.forEach { show(c, it) }
    }

    private fun show(c: Context, o: JSONObject) {
        val m = c.getSystemService(NotificationManager::class.java)
        m.createNotificationChannel(NotificationChannel(CH, "한도와 잔액 알림", NotificationManager.IMPORTANCE_DEFAULT))
        m.notify(o.getString("tag"), 1, Notification.Builder(c, CH).setSmallIcon(R.drawable.ic_note).setColor(c.getColor(R.color.icon)).setContentTitle(o.getString("title")).setContentText(o.getString("body")).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)).build())
    }
}

/** 몇 시간마다, 그리고 카드 알림을 보낸 뒤에 가계부 화면을 보이지 않게 열어 한도와 잔액을 살핀다. */
class NoticeJob : JobService() {
    private val ui = Handler(Looper.getMainLooper())
    private var web: WebView? = null

    override fun onStartJob(p: JobParameters): Boolean {
        if (!Notices.on(this) || MainActivity.showing) return false
        web?.destroy()
        val done = Runnable { close(); jobFinished(p, false) }
        web = Web.make(applicationContext).apply {
            webViewClient = object : WebViewClient() {
                override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { ui.removeCallbacksAndMessages(null); ui.post(done); return true }
            }
            webChromeClient = Web.Chrome { cmd, data ->
                when (cmd) {
                    "state" -> JSONObject().put("push", true)
                    "notices" -> { Notices.take(applicationContext, JSONArray(data)); ui.removeCallbacksAndMessages(null); ui.postDelayed(done, 300); null }
                    else -> null
                }
            }
            loadUrl(Web.HOME)
        }
        ui.postDelayed(done, 90_000)
        return true
    }
    override fun onStopJob(p: JobParameters): Boolean { ui.removeCallbacksAndMessages(null); close(); return false }
    private fun close() { web?.destroy(); web = null }

    companion object {
        private const val EVERY = 8; private const val SOON = 9
        private fun js(c: Context) = c.getSystemService(JobScheduler::class.java)
        private fun job(c: Context, id: Int) = JobInfo.Builder(id, ComponentName(c, NoticeJob::class.java)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
        fun start(c: Context) { js(c).schedule(job(c, EVERY).setPeriodic(3 * 3600_000L).setPersisted(true).build()) }
        fun soon(c: Context) { if (Notices.on(c)) js(c).schedule(job(c, SOON).setMinimumLatency(8_000).setOverrideDeadline(60_000).build()) }
        fun stop(c: Context) { js(c).cancel(EVERY); js(c).cancel(SOON) }
    }
}
