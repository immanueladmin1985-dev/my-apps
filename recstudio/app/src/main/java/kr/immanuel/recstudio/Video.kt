package kr.immanuel.recstudio

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.media.Image
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import java.io.File
import java.nio.ByteBuffer

/** 그림 한 장과 소리로 유튜브에 올릴 영상을 만든다. */
object Video {
    private const val FPS = 30
    /** 그림은 움직이지 않으므로 3초짜리 묶음 하나를 소리가 끝날 때까지 되풀이해 붙인다 */
    private const val GOP = 90
    /** 처음에는 그림이 덜 또렷하다. 세 묶음을 만들어 마지막 것만 쓰면 이어 붙인 자리에서 색이 흔들리지 않는다 */
    private const val FRAMES = GOP * 3
    private const val AVC = MediaFormat.MIMETYPE_VIDEO_AVC
    @Volatile var stop = false

    /** 고른 사진을 알맞은 크기로 줄여 둔다. 돌려 찍은 사진도 바로 선다 */
    fun takePhoto(src: ImageDecoder.Source, out: File) {
        val b = ImageDecoder.decodeBitmap(src) { d, info, _ ->
            d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            val k = 2560f / maxOf(info.size.width, info.size.height)
            if (k < 1) d.setTargetSize(maxOf(1, (info.size.width * k).toInt()), maxOf(1, (info.size.height * k).toInt()))
        }
        val tmp = File(out.path + ".tmp"); tmp.outputStream().use { b.compress(Bitmap.CompressFormat.JPEG, 92, it) }; b.recycle()
        check(tmp.renameTo(out)) { "사진을 저장하지 못했습니다" }
    }

    private class Still(val fmt: MediaFormat, val data: List<ByteArray>)

    /** picture 는 jpg. wide 가 아니면 세로 영상 */
    fun make(picture: ByteArray, audio: File, out: File, wide: Boolean, say: (Int) -> Unit) {
        val src = requireNotNull(BitmapFactory.decodeByteArray(picture, 0, picture.size)) { "그림을 읽지 못했습니다" }
        var still: Still? = null; var last: Exception? = null
        // 1080p 를 못 만드는 폰에서는 720p 로 만든다
        for (s in intArrayOf(1080, 720)) {
            val l = s * 16 / 9; val b = Bitmap.createScaledBitmap(src, if (wide) l else s, if (wide) s else l, true)
            try { still = encode(b); break } catch (e: Exception) { if (stop) throw e; last = e; android.util.Log.w("recstudio", "영상 $s", e) }
        }
        join(still ?: throw (last ?: IllegalStateException()), audio, out, say)
    }

    private fun encode(b: Bitmap): Still {
        val yuv = Yuv(b); var r = Still(MediaFormat(), emptyList())
        // 멈춘 그림은 대개 아주 작게 나온다. 비트를 꽉 채워 내보내는 폰이면 낮춰서 다시 만든다
        for (rate in intArrayOf(12_000_000, 5_000_000)) { r = encode(yuv, rate); if (r.data.sumOf { it.size } * 8L * FPS / r.data.size < 6_000_000) break }
        return r
    }

    private fun encode(yuv: Yuv, rate: Int): Still {
        val c = MediaCodec.createEncoderByType(AVC); val data = ArrayList<ByteArray>(); val keys = ArrayList<Int>(); var fmt: MediaFormat? = null
        try {
            val cap = c.codecInfo.getCapabilitiesForType(AVC)
            check(cap.videoCapabilities.isSizeSupported(yuv.w, yuv.h)) { "이 크기는 만들지 못합니다" }
            val f = MediaFormat.createVideoFormat(AVC, yuv.w, yuv.h).apply {
                setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible)
                setInteger(MediaFormat.KEY_BIT_RATE, minOf(rate, cap.videoCapabilities.bitrateRange.upper)); setInteger(MediaFormat.KEY_FRAME_RATE, FPS); setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, GOP / FPS)
                setInteger(MediaFormat.KEY_COLOR_STANDARD, MediaFormat.COLOR_STANDARD_BT709); setInteger(MediaFormat.KEY_COLOR_RANGE, MediaFormat.COLOR_RANGE_LIMITED); setInteger(MediaFormat.KEY_COLOR_TRANSFER, MediaFormat.COLOR_TRANSFER_SDR_VIDEO)
                if (cap.encoderCapabilities.isBitrateModeSupported(MediaCodecInfo.EncoderCapabilities.BITRATE_MODE_VBR)) setInteger(MediaFormat.KEY_BITRATE_MODE, MediaCodecInfo.EncoderCapabilities.BITRATE_MODE_VBR)
            }
            c.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE); c.start()
            val info = MediaCodec.BufferInfo(); var n = 0; var end = false; val limit = System.currentTimeMillis() + 90_000
            while (!end) {
                if (stop) error("취소했습니다")
                check(System.currentTimeMillis() < limit) { "영상을 만들지 못했습니다" }
                if (n <= FRAMES) {
                    val i = c.dequeueInputBuffer(5000)
                    if (i >= 0) {
                        val us = n * 1_000_000L / FPS
                        if (n == FRAMES) c.queueInputBuffer(i, 0, 0, us, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
                        else {
                            if (n == GOP * 2) c.setParameters(android.os.Bundle().apply { putInt(MediaCodec.PARAMETER_KEY_REQUEST_SYNC_FRAME, 0) })
                            val size = c.getInputBuffer(i)!!.capacity(); yuv.fill(requireNotNull(c.getInputImage(i)) { "그림을 넣지 못했습니다" }); c.queueInputBuffer(i, 0, minOf(size, yuv.w * yuv.h * 3 / 2), us, 0)
                        }
                        n++
                    }
                }
                val k = c.dequeueOutputBuffer(info, 5000)
                if (k == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) fmt = c.outputFormat
                else if (k >= 0) {
                    if (info.size > 0 && info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) {
                        if (info.flags and MediaCodec.BUFFER_FLAG_KEY_FRAME != 0) keys.add(data.size)
                        val o = c.getOutputBuffer(k)!!; o.position(info.offset); o.limit(info.offset + info.size); data.add(ByteArray(info.size).also { o.get(it) })
                    }
                    if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) end = true
                    c.releaseOutputBuffer(k, false)
                }
            }
            check(data.size >= FRAMES / 2) { "영상을 만들지 못했습니다" }
            val from = keys.lastOrNull { data.size - it >= GOP / 2 } ?: 0
            return Still(requireNotNull(fmt), data.subList(from, data.size))
        } finally { runCatching { c.stop() }; c.release() }
    }

    private fun join(s: Still, audio: File, out: File, say: (Int) -> Unit) {
        val ex = MediaExtractor(); val mux = MediaMuxer(out.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
        try {
            ex.setDataSource(audio.path); ex.selectTrack(0); val af = ex.getTrackFormat(0); val len = af.getLong(MediaFormat.KEY_DURATION)
            val v = mux.addTrack(s.fmt); val a = mux.addTrack(af); mux.start()
            val info = MediaCodec.BufferInfo(); val buf = ByteBuffer.allocateDirect(1 shl 18); var n = 0L; var told = -1
            // 소리와 그림을 시간 순서대로 번갈아 넣는다
            while (true) {
                if (stop) error("취소했습니다")
                val vt = n * 1_000_000 / FPS; val at = ex.sampleTime; val more = vt < len
                if (at < 0 && !more) break
                if (more && (at < 0 || vt <= at)) {
                    val k = (n % s.data.size).toInt(); val d = s.data[k]; info.set(0, d.size, vt, if (k == 0) MediaCodec.BUFFER_FLAG_KEY_FRAME else 0); mux.writeSampleData(v, ByteBuffer.wrap(d), info); n++
                    val p = (vt * 100 / len).toInt(); if (p != told) { told = p; say(p) }
                } else { buf.clear(); val z = ex.readSampleData(buf, 0); info.set(0, z, at, MediaCodec.BUFFER_FLAG_KEY_FRAME); mux.writeSampleData(a, buf, info); ex.advance() }
            }
            mux.stop()
        } finally { runCatching { mux.release() }; ex.release() }
    }

    /** 그림을 영상의 색(BT.709)으로 바꿔 둔 것 */
    private class Yuv(b: Bitmap) {
        val w = b.width; val h = b.height; private val y = ByteArray(w * h); private val u = ByteArray(w * h / 4); private val v = ByteArray(w * h / 4)
        init {
            val px = IntArray(w * 2)
            for (r in 0 until h step 2) {
                b.getPixels(px, 0, w, 0, r, w, 2)
                for (c in 0 until w step 2) {
                    var rs = 0; var gs = 0; var bs = 0
                    for (k in 0..3) { val i = (k shr 1) * w + c + (k and 1); val p = px[i]; val pr = p shr 16 and 255; val pg = p shr 8 and 255; val pb = p and 255; rs += pr; gs += pg; bs += pb; y[r * w + i] = (16.5f + .18259f * pr + .61423f * pg + .06201f * pb).toInt().toByte() }
                    val i = r / 2 * (w / 2) + c / 2
                    u[i] = (128.5f + (-.10064f * rs - .33857f * gs + .43922f * bs) / 4).toInt().toByte(); v[i] = (128.5f + (.43922f * rs - .39894f * gs - .04027f * bs) / 4).toInt().toByte()
                }
            }
        }
        fun fill(m: Image) { put(m.planes[0], y, w, h); put(m.planes[1], u, w / 2, h / 2); put(m.planes[2], v, w / 2, h / 2) }
        private fun put(p: Image.Plane, d: ByteArray, w: Int, h: Int) {
            val b = p.buffer; val st = p.pixelStride; val base = b.position()
            for (r in 0 until h) {
                var o = base + r * p.rowStride; var i = r * w
                if (st == 1) { b.position(o); b.put(d, i, w) } else for (c in 0 until w) { b.put(o, d[i++]); o += st }
            }
        }
    }
}
