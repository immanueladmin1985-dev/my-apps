package kr.immanuel.recstudio

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.IBinder
import android.os.PowerManager
import androidx.core.content.ContextCompat

/** 화면이 꺼지거나 다른 앱을 봐도 녹음과 재생이 이어지게 한다. */
class RecService : Service() {
    private var wake: PowerManager.WakeLock? = null

    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        if (i?.action == STOP) { Native.stop(); return START_NOT_STICKY }
        val rec = i?.getBooleanExtra("rec", false) == true
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CH, "녹음과 재생", NotificationManager.IMPORTANCE_LOW))
        val open = PendingIntent.getActivity(this, 1, Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE)
        val stop = PendingIntent.getService(this, 2, Intent(this, RecService::class.java).setAction(STOP), PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(this, CH).setSmallIcon(R.drawable.ic_stat).setContentTitle(if (rec) "녹음하는 중" else "재생하는 중")
            .setContentText("눌러서 작업 화면으로 돌아가기").setContentIntent(open).setOngoing(true).setUsesChronometer(true)
            .addAction(Notification.Action.Builder(null, "멈추기", stop).build()).build()
        val type = if (rec) ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE or ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
        val ok = runCatching { if (android.os.Build.VERSION.SDK_INT >= 30) startForeground(7, n, type) else startForeground(7, n) }.isSuccess
        if (!ok) { stopSelf(); return START_NOT_STICKY }
        if (wake == null) wake = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "recstudio:play").apply { acquire(3 * 3600 * 1000L) }
        return START_NOT_STICKY
    }

    override fun onDestroy() { runCatching { wake?.release() }; wake = null; super.onDestroy() }

    companion object {
        private const val CH = "play"
        private const val STOP = "stop"
        fun start(c: Context, rec: Boolean) = runCatching { ContextCompat.startForegroundService(c, Intent(c, RecService::class.java).putExtra("rec", rec)) }.isSuccess
        fun end(c: Context) { runCatching { c.stopService(Intent(c, RecService::class.java)) } }
    }
}
