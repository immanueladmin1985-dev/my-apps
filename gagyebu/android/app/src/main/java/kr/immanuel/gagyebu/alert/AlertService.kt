package kr.immanuel.gagyebu.alert

import android.app.Notification
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.util.concurrent.Executors

/** 문자와 카톡의 알림 가운데 카드 알림만 담는다. 다른 알림은 보지 않고 바로 넘긴다. */
class AlertService : NotificationListenerService() {
    private val work = Executors.newSingleThreadExecutor()

    override fun onListenerConnected() {
        // 이 서비스가 쉬는 동안 온 것 가운데 알림창에 남아 있는 것
        val now = try { activeNotifications } catch (e: Exception) { null } ?: return
        work.execute { var any = false; now.forEach { if (take(it)) any = true }; if (any || Box(this).waiting() > 0) send() }
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (!watched(sbn.packageName)) return
        work.execute { if (take(sbn)) send() }
    }

    private fun send() { SendJob.plan(this); val b = Box(this); val n = b.sent; if (b.flush()) SendJob.cancel(this); if (b.sent > n) NoticeJob.soon(this); MainActivity.changed() }

    private fun watched(app: String) = app in Filter.APPS || (BuildConfig.DEBUG && app == "com.android.shell")

    private fun take(sbn: StatusBarNotification): Boolean {
        if (!watched(sbn.packageName) || sbn.notification.flags and Notification.FLAG_GROUP_SUMMARY != 0) return false
        val x = sbn.notification.extras; val title = x.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
        // 가상 폰 시험: 제목이 카드로 끝나면 카톡, 아니면 문자로 본다
        val app = if (sbn.packageName != "com.android.shell") sbn.packageName else if (title.startsWith("카톡")) Filter.KAKAO else if (title.startsWith("케이비")) Filter.KBPAY else "com.samsung.android.messaging"
        val at = sbn.notification.`when`.takeIf { it > 0 } ?: sbn.postTime; val box = Box(this); var any = false
        for ((time, text) in texts(x)) if (Filter.pass(app, title, text) && box.put(app, if (time > 0) time else at, Filter.titleOf(app, title), text)) any = true
        return any
    }

    /** 대화 모양 알림이면 글마다, 아니면 가장 긴 글 하나 */
    @Suppress("DEPRECATION")
    private fun texts(x: Bundle): List<Pair<Long, String>> {
        val m = x.getParcelableArray(Notification.EXTRA_MESSAGES)?.mapNotNull { (it as? Bundle)?.let { b -> b.getLong("time") to b.getCharSequence("text")?.toString().orEmpty() } }?.filter { it.second.isNotBlank() }
        if (!m.isNullOrEmpty()) return m
        val t = listOf(Notification.EXTRA_BIG_TEXT, Notification.EXTRA_TEXT).map { x.getCharSequence(it)?.toString().orEmpty() }.maxByOrNull { it.length }.orEmpty()
        return if (t.isBlank()) emptyList() else listOf(0L to t)
    }
}
