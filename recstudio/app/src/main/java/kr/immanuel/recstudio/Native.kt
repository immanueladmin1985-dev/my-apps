package kr.immanuel.recstudio

/** C++ 소리 엔진 (app/src/main/cpp). 위치와 길이는 모두 48000Hz 프레임 수다. */
object Native {
    init { System.loadLibrary("recstudio") }

    external fun open(input: Boolean, preset: Int, device: Int, safe: Boolean): String
    external fun close()
    external fun block(ways: Int)
    external fun info(): String
    external fun estimate(): Long
    external fun setState(text: String): String
    external fun clearProject()
    external fun play(from: Long, loopA: Long, loopB: Long, stopAt: Long)
    external fun startRec(path: String, from: Long, countIn: Long, stopAt: Long, latency: Long): Boolean
    external fun stop()
    external fun stopRec(): LongArray
    external fun status(): FloatArray
    external fun position(): Long
    external fun trackPeak(id: Int): Float
    external fun recPeaks(from: Int): ByteArray
    external fun options(inGain: Float, clickVol: Float, metro: Boolean, monitor: Boolean, monTrack: Int)
    external fun calStart()
    external fun calCancel()
    external fun calRunning(): Boolean
    external fun calFinish(): Long
    external fun look(): Int
    external fun tuner(): Float
    external fun loudness(state: String, only: Int): Float
    external fun drums(out: String, pattern: String, kit: Int, bpm: Double, beats: Int, bars: Int, swing: Float): Boolean
    external fun breath(src: String, out: String, amount: Float): Boolean
    external fun reverse(src: String, out: String, from: Long, len: Long): Boolean
    external fun topLevel(src: String, from: Long, len: Long): Float
    external fun verses(path: String): DoubleArray
    external fun repair(path: String): Long
    external fun wavInfo(path: String): LongArray
    external fun peaks(path: String): ByteArray
    external fun jobProgress(): Float
    external fun jobCancel()
    external fun resample(src: String, dst: String): Boolean
    external fun denoise(src: String, dst: String, mode: Int, amount: Float): Boolean
    external fun tune(src: String, dst: String, key: Int, scale: Int, amount: Float, robot: Boolean): Boolean
    external fun stretch(src: String, dst: String, from: Long, len: Long, speed: Float, semis: Float, voice: Boolean): Boolean
    external fun render(state: String, path: String, format: String, kbps: Int, only: Int, from: Long, to: Long, lufs: Float): String
}
