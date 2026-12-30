#include <jni.h>
#include <string>
#include "core/offline.h"
#include "device.h"

using namespace rs;
static Engine &eng() { static Engine e; return e; }
static Device &dev() { static Device d(eng()); return d; }
static Progress job;

static std::string S(JNIEnv *e, jstring s) {
    if (!s) return "";
    const char *c = e->GetStringUTFChars(s, nullptr);
    std::string r(c ? c : "");
    if (c) e->ReleaseStringUTFChars(s, c);
    return r;
}
static jbyteArray bytes(JNIEnv *e, const std::vector<uint8_t> &v) {
    jbyteArray a = e->NewByteArray((jsize)v.size());
    if (a && !v.empty()) e->SetByteArrayRegion(a, 0, (jsize)v.size(), (const jbyte *)v.data());
    return a;
}
static void begin() { job.done = 0; job.cancel = false; }

#define F(ret, name) extern "C" JNIEXPORT ret JNICALL Java_kr_immanuel_recstudio_Native_##name

F(jstring, open)(JNIEnv *e, jobject, jboolean in, jint preset, jint device, jboolean safe) { return e->NewStringUTF(dev().open(in, preset, device, safe).c_str()); }
F(void, block)(JNIEnv *, jobject, jint n) { dev().block(n); }
F(void, close)(JNIEnv *, jobject) { dev().close(); }
F(jstring, info)(JNIEnv *e, jobject) { return e->NewStringUTF(dev().info().c_str()); }
F(jlong, estimate)(JNIEnv *, jobject) { return dev().estimate(); }
F(jstring, setState)(JNIEnv *e, jobject, jstring t) {
    eng().setState(S(e, t));
    std::string r;
    for (auto &m : eng().missing()) r += m + "\n";
    return e->NewStringUTF(r.c_str());
}
F(void, clearProject)(JNIEnv *, jobject) { dev().close(); eng().clearProject(); }
F(void, play)(JNIEnv *, jobject, jlong from, jlong a, jlong b, jlong stopAt) { Engine::Play p; p.from = from; p.loopA = a; p.loopB = b; p.stopAt = stopAt; eng().play(p); }
F(jboolean, startRec)(JNIEnv *e, jobject, jstring path, jlong from, jlong countIn, jlong stopAt, jlong latency) {
    eng().latency = latency;
    Engine::Play p; p.from = from; p.countIn = countIn; p.stopAt = stopAt;
    return eng().startRec(S(e, path), p);
}
F(void, stop)(JNIEnv *, jobject) { eng().stop(); }
F(jlongArray, stopRec)(JNIEnv *e, jobject) {
    auto r = eng().stopRec();
    jlong v[3] = {r.frames, r.dropped, r.failed ? 1 : 0};
    jlongArray a = e->NewLongArray(3); e->SetLongArrayRegion(a, 0, 3, v); return a;
}
// 화면이 자주 읽는 값: 재생 중, 녹음 중, 위치, 예비 박 남음, 마이크 크기, 왼쪽, 오른쪽, 리미터, 장치 끊김
F(jfloatArray, status)(JNIEnv *e, jobject) {
    Engine &g = eng();
    jfloat v[8] = {g.isPlaying() ? 1.f : 0.f, g.isRecording() ? 1.f : 0.f, (float)((double)g.countLeft() / SR), g.inPeak.exchange(0.f), g.mixer.peakL.exchange(0.f),
                   g.mixer.peakR.exchange(0.f), g.mixer.master.gr, dev().lost ? 1.f : 0.f};
    jfloatArray a = e->NewFloatArray(8); e->SetFloatArrayRegion(a, 0, 8, v); return a;
}
F(jlong, position)(JNIEnv *, jobject) { return eng().position(); }
F(jfloat, trackPeak)(JNIEnv *, jobject, jint id) { return eng().trackPeak(id); }
F(jbyteArray, recPeaks)(JNIEnv *e, jobject, jint from) { return bytes(e, eng().takeRecPeaks((size_t)std::max(0, from))); }
F(void, options)(JNIEnv *, jobject, jfloat inGain, jfloat clickVol, jboolean metro, jboolean monitor, jint monTrack) {
    Engine &g = eng(); g.inGain = inGain; g.clickVol = clickVol; g.metro = metro; g.monitor = monitor; g.monTrack = monTrack;
}
F(void, calStart)(JNIEnv *, jobject) { eng().startCalibrate(); }
F(void, calCancel)(JNIEnv *, jobject) { eng().cancelCalibrate(); }
F(jboolean, calRunning)(JNIEnv *, jobject) { return eng().calibrating(); }
F(jlong, calFinish)(JNIEnv *, jobject) { int64_t v = eng().finishCalibrate(); return v < 0 ? -1 : v + Master::LOOK; }
// 마이크로 들리는 소리의 높이(Hz). 알 수 없으면 0
F(jfloat, tuner)(JNIEnv *, jobject) { auto x = eng().recent(3072 + SR / 65 + 4); return (jfloat)detectPitch(x.data(), 3072); }
F(jfloat, loudness)(JNIEnv *e, jobject, jstring state, jint only) { return loudness(S(e, state), only); }
F(jboolean, drums)(JNIEnv *e, jobject, jstring out, jstring pattern, jint kit, jdouble bpm, jint beats, jint bars, jfloat swing) {
    begin(); return drums(S(e, out), S(e, pattern), kit, bpm, beats, bars, swing, job);
}
// 전주와 절: [처음, 끝, 비슷한 정도, 1절 처음, 2절 처음, …, 마지막 절 끝]
F(jdoubleArray, verses)(JNIEnv *e, jobject, jstring p) {
    Progress pg; auto r = findVerses(S(e, p), pg); std::vector<jdouble> v{r.start, r.end, r.score}; v.insert(v.end(), r.bounds.begin(), r.bounds.end());
    jdoubleArray a = e->NewDoubleArray((jsize)v.size()); e->SetDoubleArrayRegion(a, 0, (jsize)v.size(), v.data()); return a;
}
F(jint, look)(JNIEnv *, jobject) { return Master::LOOK; }

F(jlong, repair)(JNIEnv *e, jobject, jstring p) { return WavWriter::repair(S(e, p)); }
F(jlongArray, wavInfo)(JNIEnv *e, jobject, jstring p) {
    WavMap w; jlong v[3] = {-1, 0, 0};
    if (w.open(S(e, p))) { v[0] = w.frames; v[1] = w.ch; v[2] = w.rate; }
    jlongArray a = e->NewLongArray(3); e->SetLongArrayRegion(a, 0, 3, v); return a;
}
F(jbyteArray, peaks)(JNIEnv *e, jobject, jstring p) { return bytes(e, peaks(S(e, p))); }
F(jfloat, jobProgress)(JNIEnv *, jobject) { return job.done; }
F(void, jobCancel)(JNIEnv *, jobject) { job.cancel = true; }
F(jboolean, resample)(JNIEnv *e, jobject, jstring a, jstring b) { begin(); return resampleTo48k(S(e, a), S(e, b), job); }
F(jboolean, denoise)(JNIEnv *e, jobject, jstring a, jstring b, jint mode, jfloat amount) { begin(); return denoise(S(e, a), S(e, b), mode, amount, job); }
F(jboolean, tune)(JNIEnv *e, jobject, jstring a, jstring b, jint key, jint scale, jfloat amount, jboolean robot) {
    begin(); TuneOpt o; o.key = key; o.scale = scale; o.amount = amount; o.robot = robot; return tune(S(e, a), S(e, b), o, job);
}
F(jboolean, stretch)(JNIEnv *e, jobject, jstring a, jstring b, jlong from, jlong len, jfloat speed, jfloat semis, jboolean voice) {
    begin(); return stretch(S(e, a), S(e, b), from, len, speed, semis, voice, job);
}
F(jboolean, breath)(JNIEnv *e, jobject, jstring a, jstring b, jfloat amount) { begin(); return breath(S(e, a), S(e, b), amount, job); }
F(jboolean, reverse)(JNIEnv *e, jobject, jstring a, jstring b, jlong from, jlong len) { begin(); return reverse(S(e, a), S(e, b), from, len, job); }
F(jfloat, topLevel)(JNIEnv *e, jobject, jstring a, jlong from, jlong len) { return topLevel(S(e, a), from, len); }
F(jstring, render)(JNIEnv *e, jobject, jstring state, jstring path, jstring format, jint kbps, jint only, jlong from, jlong to, jfloat lufs) {
    begin(); RenderOpt o; o.format = S(e, format); o.kbps = kbps; o.only = only; o.from = from; o.to = to; o.lufs = lufs;
    std::string err;
    return e->NewStringUTF(renderMix(S(e, state), S(e, path), o, job, err) ? "" : err.c_str());
}
