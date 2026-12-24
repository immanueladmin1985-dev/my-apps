// 컴퓨터에서 돌리는 소리 엔진 시험: g++ 로 만들고 ./test <임시 폴더>
#include "../core/offline.h"
#include <random>
#include <csignal>
#include <sys/wait.h>
using namespace rs;
static int fails = 0;
static void ck(bool ok, const char *name, double v = 0) { printf("%s %-46s %.4f\n", ok ? "ok  " : "FAIL", name, v); if (!ok) fails++; }
static std::string dir;
static void mk(const std::string &n, int ch, std::vector<float> x, int rate = SR, int bits = 24) { WavWriter w; w.open(n, ch, bits, rate); w.write(x.data(), (int64_t)x.size() / ch); w.close(); }
static std::vector<float> rd(const std::string &n, int c = 0) { WavMap w; std::vector<float> r; if (w.open(n)) for (int64_t i = 0; i < w.frames; i++) r.push_back(w.at(i, c)); return r; }
static double rms(const std::vector<float> &x, size_t a = 0, size_t b = 0) { if (!b) b = x.size(); double s = 0; for (size_t i = a; i < b; i++) s += x[i] * x[i]; return sqrt(s / (double)(b - a)); }
static std::vector<float> sine(double f, double sec, float a = .3f, int rate = SR) { std::vector<float> x((size_t)(sec * rate)); for (size_t i = 0; i < x.size(); i++) x[i] = a * (float)sin(2 * M_PI * f * (double)i / rate); return x; }
static std::string zeros(const char *ov = nullptr) { Params p = defaultParams(); std::ostringstream o; for (float v : p) o << " " << v; return ov ? ov : o.str(); }
int main(int argc, char **argv) {
    dir = argc > 1 ? argv[1] : "/tmp/rst"; mkdir(dir.c_str(), 0755);
    std::string A = dir + "/a.wav", B = dir + "/b.wav", O = dir + "/o.wav", ST; std::mt19937 rg(3); std::normal_distribution<float> N(0, 1);
    Progress pg; std::string err;
    // 파일 읽고 쓰기
    for (int bits : {16, 24, 32}) { auto x = sine(440, 1); mk(A, 1, x, SR, bits); auto y = rd(A); double e = 0; for (size_t i = 0; i < y.size(); i++) e = std::max(e, (double)fabsf(x[i] - y[i])); ck(y.size() == x.size() && e < (bits == 16 ? 6e-5 : 1e-6), "wav round trip", e); }
    // 표본율 바꾸기
    { mk(A, 1, sine(1000, 2, .3f, 44100), 44100, 16); ck(resampleTo48k(A, B, pg), "resample"); auto y = rd(B); auto z = sine(1000, 2); double e = 0; for (size_t i = 2000; i + 4000 < y.size(); i++) e = std::max(e, (double)fabsf(y[i] - z[i])); ck(y.size() >= 95990 && e < 2e-3, "resample error", e); }
    // 믹스: 조각 위치, 리미터 지연 보정
    { std::vector<float> imp(4800, 0.f); imp[1000] = .5f; mk(A, 1, imp); ST = "M 1 0 0 0 0 0\nB 120 4\nT 1 1 0 0 0" + zeros() + "\nC " + A + " 24000 0 4800 1 0 0\n"; RenderOpt o; o.format = "wav24"; ck(renderMix(ST, O, o, pg, err), "render"); auto y = rd(O); size_t at = 0; for (size_t i = 0; i < y.size(); i++) if (fabsf(y[i]) > fabsf(y[at])) at = i; ck(at == 25000, "clip position", (double)at); ck(fabsf(y[at] - .5f) < .01, "unity gain", y[at]); }
    // 리미터
    { std::vector<float> loud(SR * 2); for (size_t i = 0; i < loud.size(); i++) loud[i] = .95f * (float)sin(i * .05); mk(A, 1, loud); ST = "M 1.8 0 0 0 0 6\nB 120 4\nT 1 1.5 0 0 0" + zeros() + "\nC " + A + " 0 0 96000 1 0 0\n"; RenderOpt o; o.format = "wav24"; renderMix(ST, O, o, pg, err); auto y = rd(O); double m = 0, d = 0; for (size_t i = 0; i < y.size(); i++) m = std::max(m, (double)fabsf(y[i])); size_t clipped = 0; for (size_t i = SR; i < SR + 24000; i++) if (fabsf(y[i]) >= .8909f) clipped++; d = clipped; ck(m < .892, "limiter ceiling", m); ck(d < 1200, "limiter not hard clipping", d); }
    // 이펙트마다: 소리가 나고, 터지지 않고, 꺼지면 원래대로
    { auto v = sine(220, 3, .25f); for (size_t i = 0; i < v.size(); i++) v[i] += .02f * N(rg); mk(A, 1, v); const char *nm[] = {"hpf", "gate", "eqlow", "eqlmid", "eqmid", "eqhigh", "comp", "deess", "drive", "chorus", "echo", "", "", "reverb"}; float val[] = {120, -30, 9, -9, 9, 9, 1, 1, 1, 1, .8f, 0, 0, 1};
      for (int i = 0; i < 14; i++) { if (!*nm[i]) continue; Params p = defaultParams(); p[(size_t)i] = val[i]; if (i == ECHO) p[ECHO_FB] = .7f; std::ostringstream o; for (float q : p) o << " " << q; ST = "M 1 0 0 0 0 0\nB 120 4\nT 1 0.8 0 0 0" + o.str() + "\nC " + A + " 0 0 144000 1 0 0\n"; RenderOpt ro; ro.format = "wav24"; renderMix(ST, O, ro, pg, err); auto y = rd(O); double r = rms(y, 24000, 140000), end = rms(y, y.size() - 480); bool fin = true; for (float q : y) if (!std::isfinite(q)) fin = false; ck(fin && r > .02 && r < .6 && end < .02, nm[i], r); } }
    // 구간별 음량, 음소거, 혼자 듣기
    { mk(A, 1, sine(330, 2)); ST = "M 1 0 0 0 0 0\nB 120 4\nT 1 1 0 0 0" + zeros() + "\nA 0 1\nA 48000 1\nA 60000 0.1\nC " + A + " 0 0 96000 1 0 0\nT 2 1 0 1 0" + zeros() + "\nC " + A + " 0 0 96000 1 0 0\n"; RenderOpt o; o.format = "wav24"; renderMix(ST, O, o, pg, err); auto y = rd(O); double q = rms(y, 70000, 90000) / rms(y, 10000, 40000); ck(fabs(q - .1) < .01, "automation", q); ck(fabs(rms(y, 10000, 40000) - .3 / sqrt(2)) < .01, "mute"); }
    // 저장 형식
    { RenderOpt o; o.format = "mp3"; ck(renderMix(ST, dir + "/o.mp3", o, pg, err), "mp3 export"); }
    // 녹음: 스피커→마이크 왕복 지연을 흉내 내고, 재서, 반주와 맞는지 본다
    { Engine e; const int L = 3137; std::vector<float> dl((size_t)L + 1, 0.f); size_t dw = 0; double phase = 0; std::vector<float> all;
      auto run = [&](int n, bool echo) { std::vector<float> in((size_t)n), out((size_t)n * 2); static std::vector<float> last; for (int i = 0; i < n; i++) in[(size_t)i] = .002f * N(rg); (void)phase; for (int i = 0; i < n; i++) { in[(size_t)i] += echo ? .2f * dl[(dw + (size_t)i) % dl.size()] : 0; } e.process(in.data(), out.data(), n); for (int i = 0; i < n; i++) dl[(dw + (size_t)i + (size_t)L) % dl.size()] = out[(size_t)i * 2]; dw = (dw + (size_t)n) % dl.size(); };
      e.startCalibrate(); while (e.calibrating()) run(192, true); float sc = 0; int64_t got = e.finishCalibrate(&sc); ck(std::llabs(got - L) <= 2, "latency measured", (double)got); ck(sc > 9, "latency confidence", sc);
      e.startCalibrate(); while (e.calibrating()) run(192, false); ck(e.finishCalibrate(&sc) == -1, "silence is rejected", sc);
      e.latency = got + Master::LOOK;
      std::vector<float> beat(SR * 4, 0.f); for (int k = 0; k < 8; k++) for (int i = 0; i < 400; i++) beat[(size_t)(k * 24000 + i)] = .6f * (float)exp(-i / 60.) * (i % 2 ? 1 : -1); mk(A, 1, beat);
      e.setState("M 1 0 0 0 0 0\nB 120 4\nT 1 1 0 0 0" + zeros() + "\nC " + A + " 0 0 192000 1 0 0\n");
      Engine::Play p; p.from = 24000; p.countIn = 96000; p.stopAt = 120000; ck(e.startRec(B, p), "rec start");
      for (int k = 0; k < 4000 && (e.isRecording() || k < 5); k++) { run(192, true); if (k % 40 == 0) std::this_thread::sleep_for(std::chrono::milliseconds(16)); }
      ck(e.isRecording() == false, "auto stop at punch end"); auto r = e.stopRec(); auto y = rd(B); ck(r.dropped == 0, "nothing dropped", (double)r.dropped);
      int64_t off = 96000 + e.latency; double worst = 0; for (int k = 0; k < 3; k++) { int64_t want = off + k * 24000, at = want - 600; for (int64_t i = want - 600; i < want + 600; i++) if (i < (int64_t)y.size() && fabsf(y[(size_t)i]) > fabsf(y[(size_t)at])) at = i; worst = std::max(worst, fabs((double)(at - want))); } ck(worst <= 3, "recorded beat vs grid (samples)", worst);
      // 재생 → 멈춤 → 다른 곳에서 다시
      Engine::Play q; q.from = 0; q.loopA = 0; q.loopB = 9600; e.play(q); for (int k = 0; k < 200; k++) run(192, false); ck(e.position() < 9700 && e.isPlaying(), "loop", (double)e.position()); e.stop(); for (int k = 0; k < 40; k++) run(192, false); ck(!e.isPlaying(), "stop"); }
    // 녹음 도중 갑자기 꺼짐
    { pid_t c = fork(); if (c == 0) { WavWriter w; w.open(B, 1, 24); auto x = sine(300, .1); for (;;) { w.write(x.data(), 4800); static int k = 0; if (++k % 10 == 0) w.checkpoint(); usleep(20000); } } usleep(1500000); kill(c, 9); int st; waitpid(c, &st, 0); int64_t n = WavWriter::repair(B); WavMap w; ck(n >= 48000 && w.open(B) && w.frames == n, "crash repair (frames kept)", (double)n); }
    // 잡음 줄이기
    for (int mode = 0; mode < 2; mode++) { std::vector<float> x(SR * 8); double ph = 0; for (size_t i = 0; i < x.size(); i++) { double t = (double)i / SR; bool on = fmod(t, 2) > .8; ph += (180 + 25 * sin(t * 9)) / SR; double s = 0; if (on) for (int h = 1; h < 14; h++) s += sin(2 * M_PI * ph * h) / h; x[i] = (float)(s * .12) + .006f * N(rg); } mk(A, 1, x); ck(denoise(A, B, mode, .9f, pg), "denoise"); auto y = rd(B); ck(y.size() == x.size(), "denoise length"); double nb = rms(x, SR * 2 + 9600, SR * 2 + 33600), na = rms(y, SR * 2 + 9600, SR * 2 + 33600); ck(20 * log10(na / nb) < -12, "noise change dB", 20 * log10(na / nb)); double best = -9; int bl = 0; for (int d = -1200; d <= 1200; d += 8) { double s = 0; for (size_t i = SR * 3; i < SR * 4; i += 3) s += x[i] * y[(size_t)((int)i + d)]; if (s > best) best = s, bl = d; } ck(std::abs(bl) <= 8, "denoise aligned", bl); double vb = rms(x, SR * 3, SR * 3 + 40000), va = rms(y, SR * 3, SR * 3 + 40000); ck(mode == 1 || fabs(20 * log10(va / vb)) < 1.5, "voice kept dB", 20 * log10(va / vb)); }
    // 음정 보정
    { double notes[] = {220, 246.94, 261.63, 293.66, 329.63, 293.66, 261.63, 220}; std::vector<float> x(SR * 8); double ph = 0; for (size_t i = 0; i < x.size(); i++) { size_t k = i / SR; double off = (k == 4 ? 30 : -38) + 28 * sin(2 * M_PI * 5.5 * (double)i / SR); double f = notes[k] * pow(2, off / 1200); ph += f / SR; double s = 0; for (int h = 1; h < 13; h++) s += sin(2 * M_PI * ph * h) / h; x[i] = (float)(s * .15); } mk(A, 1, x);
      for (int robot = 0; robot < 2; robot++) { TuneOpt o; o.key = 9; o.scale = 1; o.robot = robot; ck(tune(A, B, o, pg), "tune"); auto y = rd(B); ck(y.size() == x.size(), "tune length"); double b = 0, a = 0; int c = 0; for (int k = 0; k < 8; k++) { double sb = 0, sa = 0; int n = 0; for (int i = 0; i < 40; i++) { size_t q = (size_t)(k * SR + 9600 + i * 654); double fb = detectPitch(&x[q], 1536), fa = detectPitch(&y[q], 1536); if (!fb || !fa) continue; sb += 1200 * log2(fb / notes[k]); sa += 1200 * log2(fa / notes[k]); n++; } b += fabs(sb / n); a += fabs(sa / n); c++; } printf("     cents before %.1f\n", b / c); ck(a / c < 6, robot ? "tune robot cents after" : "tune natural cents after", a / c); } }
    // 속도와 키
    { auto x = sine(440, 4); for (size_t i = 0; i < 200; i++) x[96000 + i] += .6f; mk(A, 1, x); ck(stretch(A, B, 0, 192000, 1.25f, 0, false, pg), "stretch"); auto y = rd(B); ck(y.size() == 153600, "stretch length", (double)y.size()); double f = detectPitch(&y[60000], 2000); ck(fabs(1200 * log2(f / 440)) < 5, "stretch keeps pitch", f); size_t at = 60000; for (size_t i = 60000; i < 100000; i++) if (fabsf(y[i]) > fabsf(y[at])) at = i; ck(fabs((double)at - 76800) < 1500, "stretch timing", (double)at); stretch(A, B, 0, 192000, 1, 3, false, pg); y = rd(B); f = detectPitch(&y[60000], 2000); ck(fabs(1200 * log2(f / 523.25)) < 6, "key +3", f); }
    printf(fails ? "\n%d FAILED\n" : "\nALL OK\n", fails);
    return fails != 0;
}
