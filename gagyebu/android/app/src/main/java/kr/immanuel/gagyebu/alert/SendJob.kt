package kr.immanuel.gagyebu.alert

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import kotlin.concurrent.thread

/** 못 보낸 것이 있으면 인터넷이 될 때 다시 보낸다. 폰을 껐다 켜도 이어진다. */
class SendJob : JobService() {
    override fun onStartJob(p: JobParameters): Boolean { thread { jobFinished(p, !Box(this).flush()) }; return true }
    override fun onStopJob(p: JobParameters) = true

    companion object {
        private const val ID = 7
        private fun js(c: Context) = c.getSystemService(JobScheduler::class.java)
        fun plan(c: Context) { if (js(c).getPendingJob(ID) == null) js(c).schedule(JobInfo.Builder(ID, ComponentName(c, SendJob::class.java)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setMinimumLatency(60_000).setBackoffCriteria(120_000, JobInfo.BACKOFF_POLICY_LINEAR).setPersisted(true).build()) }
        fun cancel(c: Context) = js(c).cancel(ID)
    }
}
