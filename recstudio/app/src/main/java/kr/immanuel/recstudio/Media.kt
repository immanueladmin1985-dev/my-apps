package kr.immanuel.recstudio

import android.content.ContentValues
import android.content.Context
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import android.media.AudioFormat
import android.net.Uri
import android.os.Environment
import android.provider.MediaStore
import android.provider.OpenableColumns
import java.io.BufferedOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder

/** 폰에 들어 있는 변환기로 소리 파일을 풀고(mp3, m4a, 동영상 등) m4a 로 묶는다. */
object Media {
    const val FOLDER = "우리 녹음실"

    fun displayName(ctx: Context, uri: Uri): String = runCatching {
        ctx.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null }
    }.getOrNull() ?: "불러온 소리"

    /** 소리를 풀어 16비트 또는 32비트 실수 WAV 로 쓴다. */
    fun decode(ctx: Context, uri: Uri, out: File) {
        // WAV 는 풀 것이 없으니 원래 음질 그대로 쓴다 (24비트, 32비트 포함)
        val wav = ctx.contentResolver.openInputStream(uri)?.use { s -> val h = ByteArray(12); var n = 0; while (n < 12) { val r = s.read(h, n, 12 - n); if (r < 0) break; n += r }; String(h, 0, 4, Charsets.ISO_8859_1) == "RIFF" && String(h, 8, 4, Charsets.ISO_8859_1) == "WAVE" } == true
        if (wav) {
            ctx.contentResolver.openInputStream(uri)!!.use { s -> out.outputStream().use { s.copyTo(it) } }
            if (Native.wavInfo(out.path)[0] > 0) return
        }
        val ex = MediaExtractor()
        try {
            ctx.contentResolver.openAssetFileDescriptor(uri, "r").use { fd ->
                requireNotNull(fd) { "파일을 열지 못했습니다" }
                if (fd.declaredLength < 0) ex.setDataSource(fd.fileDescriptor) else ex.setDataSource(fd.fileDescriptor, fd.startOffset, fd.declaredLength)
            }
            val ti = (0 until ex.trackCount).firstOrNull { ex.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true }
                ?: error("소리가 들어 있지 않은 파일입니다")
            ex.selectTrack(ti)
            val inFmt = ex.getTrackFormat(ti); val mime = inFmt.getString(MediaFormat.KEY_MIME)!!
            var rate = inFmt.getInteger(MediaFormat.KEY_SAMPLE_RATE); var ch = inFmt.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
            // 압축을 풀 때는 더 고운 값으로 받는다. 못 하는 변환기는 16비트로 준다고 알려 온다
            if (mime != MediaFormat.MIMETYPE_AUDIO_RAW) inFmt.setInteger(MediaFormat.KEY_PCM_ENCODING, AudioFormat.ENCODING_PCM_FLOAT)
            var enc = if (mime == MediaFormat.MIMETYPE_AUDIO_RAW && inFmt.containsKey(MediaFormat.KEY_PCM_ENCODING)) inFmt.getInteger(MediaFormat.KEY_PCM_ENCODING) else AudioFormat.ENCODING_PCM_16BIT
            val codec = MediaCodec.createDecoderByType(mime)
            var bytes = 0L
            try {
                codec.configure(inFmt, null, null, 0); codec.start()
                BufferedOutputStream(out.outputStream(), 1 shl 16).use { o ->
                    o.write(ByteArray(44))
                    val info = MediaCodec.BufferInfo(); var eos = false; var end = false
                    while (!end) {
                        if (!eos) {
                            val i = codec.dequeueInputBuffer(5000)
                            if (i >= 0) {
                                val n = ex.readSampleData(codec.getInputBuffer(i)!!, 0)
                                if (n < 0) { codec.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); eos = true }
                                else { codec.queueInputBuffer(i, 0, n, ex.sampleTime, 0); ex.advance() }
                            }
                        }
                        val k = codec.dequeueOutputBuffer(info, 5000)
                        if (k == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                            val f = codec.outputFormat
                            rate = f.getInteger(MediaFormat.KEY_SAMPLE_RATE); ch = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
                            enc = if (f.containsKey(MediaFormat.KEY_PCM_ENCODING)) f.getInteger(MediaFormat.KEY_PCM_ENCODING) else AudioFormat.ENCODING_PCM_16BIT
                        } else if (k >= 0) {
                            if (info.size > 0) {
                                val b = codec.getOutputBuffer(k)!!; b.position(info.offset); b.limit(info.offset + info.size)
                                val a = ByteArray(info.size); b.get(a); o.write(a); bytes += a.size
                            }
                            codec.releaseOutputBuffer(k, false)
                            if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) end = true
                        }
                    }
                }
            } finally { runCatching { codec.stop() }; codec.release() }
            check(bytes > 0) { "이 파일의 소리를 풀지 못했습니다" }
            // 21 = 24비트 묶음, 22 = 32비트 정수 (안드로이드 12부터 이름이 있다)
            val bits = when (enc) { AudioFormat.ENCODING_PCM_FLOAT, 22 -> 32; 21 -> 24; AudioFormat.ENCODING_PCM_8BIT -> 8; else -> 16 }
            RandomAccessFile(out, "rw").use { it.write(header(ch, rate, bits, bytes, enc == AudioFormat.ENCODING_PCM_FLOAT)) }
        } finally { ex.release() }
    }

    private fun header(ch: Int, rate: Int, bits: Int, bytes: Long, float: Boolean): ByteArray = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN).apply {
        put("RIFF".toByteArray()); putInt((bytes + 36).toInt()); put("WAVEfmt ".toByteArray()); putInt(16)
        putShort(if (float) 3 else 1); putShort(ch.toShort()); putInt(rate); putInt(rate * ch * bits / 8); putShort((ch * bits / 8).toShort()); putShort(bits.toShort())
        put("data".toByteArray()); putInt(bytes.toInt())
    }.array()

    /** 엔진이 만든 16비트 스테레오 WAV 를 m4a(AAC)로 */
    fun toM4a(wav: File, out: File, kbps: Int) {
        val fmt = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, 48000, 2).apply {
            setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC)
            setInteger(MediaFormat.KEY_BIT_RATE, kbps * 1000); setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 1 shl 15)
        }
        val c = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC)
        val mux = MediaMuxer(out.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
        try {
            c.configure(fmt, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE); c.start()
            FileInputStream(wav).buffered(1 shl 16).use { s ->
                s.skip(44)
                val info = MediaCodec.BufferInfo(); val buf = ByteArray(8192); var sent = 0L; var eos = false; var end = false; var tr = -1
                while (!end) {
                    if (!eos) {
                        val i = c.dequeueInputBuffer(5000)
                        if (i >= 0) {
                            val b = c.getInputBuffer(i)!!; b.clear()
                            val want = minOf(buf.size, b.capacity()) / 4 * 4; var n = 0
                            while (n < want) { val r = s.read(buf, n, want - n); if (r < 0) break; n += r }
                            val us = sent / 4 * 1_000_000 / 48000
                            if (n <= 0) { c.queueInputBuffer(i, 0, 0, us, MediaCodec.BUFFER_FLAG_END_OF_STREAM); eos = true }
                            else { b.put(buf, 0, n); c.queueInputBuffer(i, 0, n, us, 0); sent += n }
                        }
                    }
                    val k = c.dequeueOutputBuffer(info, 5000)
                    if (k == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { tr = mux.addTrack(c.outputFormat); mux.start() }
                    else if (k >= 0) {
                        if (info.size > 0 && info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) mux.writeSampleData(tr, c.getOutputBuffer(k)!!, info)
                        c.releaseOutputBuffer(k, false)
                        if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) end = true
                    }
                }
            }
            mux.stop()
        } finally { runCatching { c.stop() }; c.release(); runCatching { mux.release() } }
    }

    private fun safe(name: String) = name.replace(Regex("[\\\\/:*?\"<>|\\p{Cntrl}]"), " ").trim().trimStart('.').take(80).ifEmpty { "녹음" }

    /** 영상에 넣을 때는 유튜브가 권하는 만큼 곱게 묶고, 못 하는 폰에서는 조금 낮춘다 */
    fun toM4aBest(wav: File, out: File) { runCatching { toM4a(wav, out, 384) }.onFailure { out.delete(); toM4a(wav, out, 256) } }

    /** 완성곡은 음악 폴더, 영상은 동영상 폴더, 썸네일은 사진 폴더, 백업은 다운로드 폴더의 "우리 녹음실"에 넣는다. */
    fun publish(ctx: Context, src: File, name: String, mime: String, sub: String = ""): Uri {
        val vol = MediaStore.VOLUME_EXTERNAL_PRIMARY
        val (base, to) = when (mime.substringBefore('/')) {
            "audio" -> Environment.DIRECTORY_MUSIC to MediaStore.Audio.Media.getContentUri(vol)
            "video" -> Environment.DIRECTORY_MOVIES to MediaStore.Video.Media.getContentUri(vol)
            "image" -> Environment.DIRECTORY_PICTURES to MediaStore.Images.Media.getContentUri(vol)
            else -> Environment.DIRECTORY_DOWNLOADS to MediaStore.Downloads.EXTERNAL_CONTENT_URI
        }
        val v = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, safe(name.substringBeforeLast('.')) + "." + name.substringAfterLast('.'))
            put(MediaStore.MediaColumns.MIME_TYPE, mime)
            put(MediaStore.MediaColumns.RELATIVE_PATH, "$base/$FOLDER" + if (sub.isEmpty()) "" else "/" + safe(sub))
            put(MediaStore.MediaColumns.IS_PENDING, 1)
        }
        val r = ctx.contentResolver
        val uri = r.insert(to, v)
            ?: error("저장할 자리를 만들지 못했습니다")
        try {
            r.openOutputStream(uri).use { o -> requireNotNull(o); src.inputStream().use { it.copyTo(o) } }
            r.update(uri, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
            return uri
        } catch (e: Exception) { r.delete(uri, null, null); throw e }
    }
}
