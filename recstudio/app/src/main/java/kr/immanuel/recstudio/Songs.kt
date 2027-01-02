package kr.immanuel.recstudio

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.io.OutputStream
import java.util.zip.Deflater
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

/**
 * 곡 하나 = songs/<id>/ 폴더 하나.
 *  song.json       화면(JS)이 쓰는 작업 내용
 *  song.prev.json  바로 전 저장본 (저장 도중 꺼졌을 때 쓴다)
 *  audio/x.wav     녹음과 불러온 소리 (48kHz)
 *  cover.jpg       썸네일과 영상에 쓰는 사진
 */
class Songs(ctx: Context) {
    private val root = File(ctx.filesDir, "songs").apply { mkdirs() }
    /** 실제 공간의 울림 파일. 앱에 든 것과 사용자가 불러온 것(u 로 시작)이 함께 있다 */
    val ir = File(ctx.filesDir, "ir").apply { mkdirs() }
    private val trash = File(ctx.filesDir, "trash").apply { mkdirs() }

    companion object {
        private val ID = Regex("[A-Za-z0-9_-]{1,40}")
        private val AUDIO = Regex("[A-Za-z0-9_-]{1,60}\\.wav")
        val IR = Regex("u[a-z0-9]{1,40}\\.wav")
        private const val WEEK = 7L * 24 * 3600 * 1000
        fun newId(prefix: String) = prefix + java.lang.Long.toString(System.currentTimeMillis(), 36) + (1000..9999).random()
    }

    fun dir(id: String): File { require(ID.matches(id)) { "잘못된 곡 이름" }; return File(root, id) }
    fun audioDir(id: String) = File(dir(id), "audio").apply { mkdirs() }
    fun audio(id: String, name: String): File { require(AUDIO.matches(name)) { "잘못된 파일 이름" }; return File(audioDir(id), name) }

    fun cover(id: String) = File(dir(id), "cover.jpg")

    fun load(id: String): JSONObject? = read(File(dir(id), "song.json")) ?: read(File(dir(id), "song.prev.json"))

    private fun read(f: File): JSONObject? = runCatching { JSONObject(f.readText()) }.getOrNull()

    @Synchronized
    fun save(id: String, json: String) {
        JSONObject(json)
        val d = dir(id).apply { mkdirs() }
        val now = File(d, "song.json"); val tmp = File(d, "song.tmp")
        FileOutputStream(tmp).use { it.write(json.toByteArray()); it.fd.sync() }
        if (now.exists()) now.renameTo(File(d, "song.prev.json"))
        check(tmp.renameTo(now)) { "저장하지 못했습니다" }
    }

    fun list(): JSONArray {
        val a = JSONArray()
        (root.listFiles() ?: emptyArray()).filter { it.isDirectory }.mapNotNull { d ->
            val j = load(d.name) ?: return@mapNotNull null
            JSONObject().put("id", d.name).put("name", j.optString("name", "이름 없는 곡")).put("updated", j.optLong("updated"))
                .put("length", j.optLong("length")).put("tracks", j.optJSONArray("tracks")?.length() ?: 0).put("size", size(d))
        }.sortedByDescending { it.getLong("updated") }.forEach { a.put(it) }
        return a
    }

    private fun size(f: File): Long = if (f.isFile) f.length() else (f.listFiles() ?: emptyArray()).sumOf { size(it) }

    fun remove(id: String) {
        val to = File(trash, id); to.deleteRecursively()
        dir(id).renameTo(to); to.setLastModified(System.currentTimeMillis())
    }
    fun restore(id: String) { require(ID.matches(id)); if (!dir(id).exists()) File(trash, id).renameTo(dir(id)) }
    /** 지운 지 일주일이 지난 곡만 정말로 지운다. */
    fun sweep() { (trash.listFiles() ?: emptyArray()).filter { System.currentTimeMillis() - it.lastModified() > WEEK }.forEach { it.deleteRecursively() } }

    fun copy(id: String, name: String): String {
        val j = load(id) ?: error("곡을 찾지 못했습니다")
        val to = newId("s")
        dir(id).copyRecursively(dir(to), overwrite = true)
        j.remove("file"); save(to, j.put("name", name).put("updated", System.currentTimeMillis()).toString())
        return to
    }

    /** 작업 내용 어디에도 나오지 않는 소리 파일을 치운다. 곡을 열 때 한 번만 부른다. */
    fun clean(id: String) {
        val text = (load(id) ?: return).toString()
        (audioDir(id).listFiles() ?: emptyArray()).forEach { if (!text.contains(it.name.removeSuffix(".wav"))) it.delete() }
    }

    fun backup(id: String, out: OutputStream) {
        ZipOutputStream(out.buffered()).use { z ->
            z.setLevel(Deflater.BEST_SPEED)
            val d = dir(id)
            val text = (load(id) ?: error("곡을 찾지 못했습니다")).toString()
            z.putNextEntry(ZipEntry("song.json")); z.write(text.toByteArray()); z.closeEntry()
            IR.findAll(text).map { it.value }.distinct().map { File(ir, it) }.filter { it.exists() }.forEach { f ->
                z.putNextEntry(ZipEntry("ir/" + f.name)); f.inputStream().use { it.copyTo(z) }; z.closeEntry()
            }
            cover(id).takeIf { it.exists() }?.let { f -> z.putNextEntry(ZipEntry(f.name)); f.inputStream().use { it.copyTo(z) }; z.closeEntry() }
            (File(d, "audio").listFiles() ?: emptyArray()).forEach { f ->
                z.putNextEntry(ZipEntry("audio/" + f.name)); f.inputStream().use { it.copyTo(z) }; z.closeEntry()
            }
        }
    }

    fun unpack(input: InputStream): String {
        val id = newId("s"); var ok = false
        try {
            ZipInputStream(input.buffered()).use { z ->
                while (true) {
                    val e = z.nextEntry ?: break
                    val n = e.name
                    when {
                        n == "song.json" -> { save(id, z.readBytes().toString(Charsets.UTF_8)); ok = true }
                        n == "cover.jpg" -> cover(id).apply { parentFile!!.mkdirs() }.outputStream().use { z.copyTo(it) }
                        n.startsWith("ir/") && IR.matches(n.removePrefix("ir/")) -> File(ir, n.removePrefix("ir/")).let { f -> if (!f.exists()) f.outputStream().use { z.copyTo(it) } }
                        n.startsWith("audio/") && AUDIO.matches(n.removePrefix("audio/")) -> audio(id, n.removePrefix("audio/")).outputStream().use { z.copyTo(it) }
                    }
                }
            }
            check(ok) { "백업 파일이 아닙니다" }
            return id
        } catch (e: Exception) { dir(id).deleteRecursively(); throw e }
    }
}
