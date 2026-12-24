// 컴퓨터에서 돌리는 소리 엔진 시험: g++ 로 만들고 ./test <임시 폴더>
#include "../core/offline.h"
#include "../core/conv.h"
#include <random>
#include <fstream>
#include <chrono>
#include <thread>
#include <mutex>
#include <atomic>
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
// 팬플룻처럼 숨소리가 섞이고 음마다 끊기는 소리
static std::vector<float> flute(double sec, double on) {
    std::vector<float> x((size_t)(sec * SR), 0.f); std::mt19937 g(1); std::normal_distribution<float> N(0, 1); static const double nt[8] = {587.33, 739.99, 880, 1174.66, 880, 659.26, 987.77, 587.33}; double ph = 0; float lp = 0;
    for (size_t i = 0; i < x.size() && (double)i < on * SR; i++) { double t = (double)(i % 24000) / SR, e = std::min(1., t / .04) * std::min(1., std::max(0., (.44 - t) / .05)); ph += 2 * M_PI * nt[i / 24000 % 8] * (1 + .004 * sin(2 * M_PI * 5 * t)) / SR; lp += (N(g) - lp) * .3f; x[i] = (float)(e * (.22 * sin(ph) + .03 * sin(2 * ph) + .05 * sin(3 * ph) + .008 * sin(5 * ph) + .012 * lp)); }
    return x;
}
static std::string zeros() { return " 1"; }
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
    // 화면에 있는 이펙트와 묶음을 모두, 기본값과 끝값과 아무 값으로 돌린다. 크기가 터지지 않고, 멈추면 잦아들고, 끊길 만큼 무겁지 않아야 한다
    if (argc > 2) {
        std::ifstream f(argv[2]); std::string w, id; int cnt; std::atomic<int> total{0}, bad{0}; double worst = 0; std::string slow; std::mutex mu; const auto x = flute(16, 3);
        struct Job { std::string id; std::vector<FxS> c; }; std::vector<Job> jobs;
        while (f >> w >> id >> cnt) { Job j; j.id = id; for (int k = 0; k < cnt; k++) { std::string F, u, ty, pa; int on; FxS s; f >> F >> u >> ty >> on; for (float &q : s.p) f >> q; f >> pa; s.n = std::make_shared<Node>(ty, pa); if (s.n->ok()) s.n->prime(s.p); else { printf("FAIL no effect %s\n", ty.c_str()); fails++; } j.c.push_back(s); } jobs.push_back(j); }
        auto work = [&](size_t from) { NoDenormals nd; for (size_t q = from; q < jobs.size(); q += 4) {
            const std::string &id = jobs[q].id; char how = id.back(); size_t n = how == '0' || how == 'p' ? x.size() : (size_t)SR * 5; auto l = x, r = x; l.resize(n); r.resize(n); float mn = 1; auto t0 = std::chrono::steady_clock::now();
            for (size_t i = 0; i + 64 <= n; i += 64) runChain(jobs[q].c, 1, mn, &l[i], &r[i], 64);
            double cpu = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count() / ((double)n / SR), pk = 0; bool fin = true; for (size_t i = 0; i < n; i++) { if (!std::isfinite(l[i] + r[i])) fin = false; pk = std::max(pk, (double)std::max(fabsf(l[i]), fabsf(r[i]))); }
            double g = rms(l, 0, SR * 3) / rms(x, 0, SR * 3), g2 = rms(r, 0, SR * 3) / rms(x, 0, SR * 3), end = rms(l, n - SR / 2, n), G = 20 * log10((g + g2) / 2 + 1e-9);
            std::lock_guard<std::mutex> k(mu); bool ok = fin && pk < 8; if (how == '0' || how == 'p') { ok = ok && G > -7 && G < 7 && pk < 1.3 && end < 0.012; if (cpu > worst) { worst = cpu; slow = id; } if (getenv("FXV")) printf("     %-14s %+.1f %.2f %.4f %.1f%%\n", id.c_str(), G, pk, end, cpu * 100); }
            total++; if (!ok) { bad++; printf("FAIL %-16s gain %+.1f peak %.2f end %.4f%s\n", id.c_str(), G, pk, end, fin ? "" : " nan"); } jobs[q].c.clear();
        } };
        { std::vector<std::thread> ts; for (size_t i = 0; i < 4; i++) ts.emplace_back(work, i); for (auto &t : ts) t.join(); }
        ck(total > 500 && !bad, "every effect and preset", (double)total); printf("     heaviest %s %.1f%%\n", slow.c_str(), worst * 100);
        // 화음은 조를 따라간다: 라장조에서 레 위 3도는 파#, 미 위 3도는 솔
        auto tone = [&](const char *ty, std::vector<float> p, double hz, double want, const char *nm) { p.resize(8); Node nd2(ty, ""); nd2.prime(p.data()); auto a = sine(hz, 3, .2f), b = a; for (size_t i = 0; i + 64 <= a.size(); i += 64) nd2.process(&a[i], &b[i], 64, p.data(), true); auto mag = [&](double q) { double s = 0, c = 0; for (int i = 0; i < SR; i++) { double w = .5 - .5 * cos(2 * M_PI * i / SR), t = 2 * M_PI * q * i / SR; s += a[(size_t)(SR + i)] * w * sin(t); c += a[(size_t)(SR + i)] * w * cos(t); } return sqrt(s * s + c * c); }; double best = 0, at = 0; for (double q = want * .94; q < want * 1.06; q *= 1.0015) { double m = mag(q); if (m > best) { best = m; at = q; } } ck(best > 200 && fabs(1200 * log2(at / want)) < 12, nm, 1200 * log2(at / want)); };
        tone("harmony", {1, 0, 1, 0, 2, 0, 0}, 587.33, 739.99, "harmony third above re"); tone("harmony", {1, 0, 1, 0, 2, 0, 0}, 659.26, 783.99, "harmony third above mi"); tone("harmony", {6, 0, 1, 0, 2, 0, 0}, 880, 739.99, "harmony third below la"); tone("harmony", {2, 0, 1, 0, 2, 0, 0}, 1567.98, 2349.3, "harmony fifth above high sol");
        tone("octave", {1, 0, 0}, 587.33, 293.66, "octave below"); tone("synth", {2, 1, 1, .5f, 0, 0}, 1174.66, 1174.66, "synth follows"); tone("synth", {0, 0, 1, .5f, 0, 0}, 987.77, 493.88, "synth octave down"); tone("synth", {2, 1, 1, .5f, 0, 0}, 2349.3, 2349.3, "synth follows high");
    }
    // 이펙트마다: 소리가 나고, 터지지 않고, 멈추면 잦아든다
    { auto v = sine(220, 3, .25f); for (size_t i = 0; i < v.size(); i++) v[i] += .02f * N(rg); mk(A, 1, v); { std::vector<float> ir(48000, 0.f); for (size_t i = 0; i < ir.size(); i++) ir[i] = .3f * N(rg) * (float)exp(-(double)i / 6000); ir[0] = .9f; mk(dir + "/ir.wav", 2, ir); }
      const char *fx[] = {"eq 9 -9 9 9", "eq8 9 -9 9 -9 9 -9 9 9", "cut 120 3000", "wah 1 400 4 1", "gate -30", "deess 1", "comp 1", "comp2 -30 8 5 100 6", "limit 12 -3 100", "drive 1", "crush 6 8000 1", "phone 400 3200 1 1", "chorus 1 1", "flanger 0.3 1 0.9 1", "phaser 0.5 1 0.9 1", "trem 200 1 1", "autopan 700 1 0", "vibrato 6 1", "echo 0.8 350 0.7 0.42 0", "echo 0.8 200 0.7 1 1", "verb 1 1 1 9000 0", "verb 1 1 0.6 9000 1", "verb 1 1 0.3 9000 2", "verb 1 1 1 9000 3", "space 1 1 16000 20 0 0 0 0 " , "pitch 7 -12 1 1 1", "robot 90 1 1", "double 1 30 1", "wide 2 1",
        "air 1 0.5 0.5 0", "soft 1 0.5 1", "press 1 0.25 1 0.5 0.5 1", "tube 1 1", "tape 0.8 0.5 0.5 1 0.5 0.5 1 0.5", "amp 1 0.5 0.8 1", "dense 1 0 1 1", "ensemble 1 1", "tapeecho 0.5 0.6 0.5 0 0.5 0.6", "plate 1 0.5 1 0 0.8", "galaxy 0.5 0.5 0.5 1 0.5 0.6", "far 1 0.6 1", "podcast 1 1"};
      for (const char *f : fx) { std::string q = f; size_t sp = q.find(' '); std::string nm = q.substr(0, sp), val = q.substr(sp); if (nm == "space") val += dir + "/ir.wav"; ST = "M 1 0 0 0 0 0\nB 120 4\nT 1 0.8 0 0 0 1\nF 7 " + nm + " 1" + val + "\nC " + A + " 0 0 144000 1 0 0\n"; RenderOpt ro; ro.format = "wav24"; renderMix(ST, O, ro, pg, err); auto y = rd(O); double r = rms(y, 24000, 140000), end = rms(y, y.size() - 480); bool fin = true; for (float z : y) if (!std::isfinite(z)) fin = false; ck(fin && r > .02 && r < .7 && end < .02, f, r); } }
    // 모르는 이펙트와 없는 울림 파일은 건너뛴다
    { ST = "M 1 0 0 0 0 0\nB 120 4\nT 1 1 0 0 0 1\nF 1 nope 1 1 2\nF 2 space 1 1 1 16000 0 0 0 0 0 /none.wav\nC " + A + " 0 0 144000 1 0 0\n"; RenderOpt o; o.format = "wav24"; ck(renderMix(ST, O, o, pg, err), "unknown effect skipped"); auto y = rd(O), x = rd(A); double e = 0; for (size_t i = 500; i < 90000; i++) e = std::max(e, (double)fabsf(y[i] - x[i])); ck(e < 2e-3, "unknown effect leaves sound", e); }
    // 섞는 정도 0 이면 원래 소리
    { ST = "M 1 0 0 0 0 0\nB 120 4\nT 1 1 0 0 0 0\nF 1 drive 1 1\nF 2 verb 1 1 1 1 9000 2\nC " + A + " 0 0 144000 1 0 0\n"; RenderOpt o; o.format = "wav24"; renderMix(ST, O, o, pg, err); auto y = rd(O), x = rd(A); double e = 0; for (size_t i = 500; i < 90000; i++) e = std::max(e, (double)fabsf(y[i] - x[i])); ck(e < 2e-3, "mix 0 is dry", e); }
    // 울림 입히기가 정의대로 계산한 값과 같은지
    { std::vector<float> ir(3001 * 2); for (int i = 0; i < 3001; i++) { ir[(size_t)i * 2] = .2f * N(rg) * (float)exp(-i / 700.); ir[(size_t)i * 2 + 1] = .2f * N(rg) * (float)exp(-i / 500.); } mk(dir + "/ir2.wav", 2, ir); auto h = Impulse::load(dir + "/ir2.wav"); Conv c(h); double en = 0; auto hl = rd(dir + "/ir2.wav", 0), hr = rd(dir + "/ir2.wav", 1); for (int i = 0; i < 3001; i++) en += (hl[(size_t)i] * hl[(size_t)i] + hr[(size_t)i] * hr[(size_t)i]) * .5; float s = (float)(.8 / sqrt(en));
      std::vector<float> l(9000), r(9000), xl, xr; for (size_t i = 0; i < 9000; i++) { l[i] = .1f * N(rg); r[i] = .1f * N(rg); } xl = l; xr = r; int steps[] = {64, 64, 17, 47, 64, 1, 63}; size_t at = 0; for (int k = 0; at + 64 < 9000; k++) { int n = steps[k % 7]; c.run(&l[at], &r[at], n); at += (size_t)n; } double e = 0; for (size_t i = 6000; i < 8500; i += 13) { double a = 0, b = 0; for (size_t k = 0; k < 3001; k++) { float fo = 3001 - (int)k < 4800 && (int)k > 3001 - 4800 ? (float)(3001 - (int)k) / 4800.f : 1.f; a += xl[i - 512 - k] * hl[k] * s * fo; b += xr[i - 512 - k] * hr[k] * s * fo; } e = std::max(e, std::max(fabs(a - l[i]), fabs(b - r[i]))); } ck(e < 2e-4, "convolution matches definition", e); }
    // 높이 바꾸기
    { for (float st : {-7.f, -3.f, 4.f, 12.f}) { std::vector<float> x(SR * 2); double ph = 0; for (size_t i = 0; i < x.size(); i++) { ph += 220. / SR; double s = 0; for (int h = 1; h < 10; h++) s += sin(2 * M_PI * ph * h) / h; x[i] = (float)s * .15f; } Node n("pitch", "-"); float p[NP] = {st, 0, 0, 0, 1}; auto r = x; for (size_t i = 0; i + 64 <= x.size(); i += 64) n.process(&x[i], &r[i], 64, p, true); double c = 0; int k = 0; for (size_t q = SR; q < SR * 2 - 4000; q += 1777) { double f = detectPitch(&x[q], 1536); if (f) { c += 1200 * log2(f / (220 * pow(2, st / 12))); k++; } } ck(k > 15 && fabs(c / k) < 12, "live pitch shift (cents off)", c / std::max(1, k)); } }
    // 크기 재기: -23 LUFS 기준음 (1kHz, 양쪽 -23dB)
    { mk(A, 1, sine(1000, 5, db2g(-23))); float v = loudness("M 1 0 0 0 0 0\nB 120 4\nT 3 0.2 0.5 0 0 1\nC " + A + " 48000 0 240000 1 0 0\n", 3); ck(fabs(v + 23) < .3, "loudness", v); }
    // 거꾸로, 가장 큰 값
    { auto x = sine(440, 2, .2f); x[1000] = .9f; mk(A, 1, x); ck(reverse(A, B, 500, 48000, pg), "reverse"); auto y = rd(B); ck(y.size() == 48000 && fabsf(y[47999 - 500] - .9f) < .001f && fabsf(y[0] - x[48499]) < .001f, "reverse order", y.size()); ck(fabsf(topLevel(A, 0, 96000) - .9f) < .001f, "top"); ck(fabsf(topLevel(A, 5000, 40000) - .2f) < .002f, "top part"); }
    // 숨소리 줄이기: 음 사이의 숨소리만 작아지고 음은 그대로
    { std::vector<float> x(SR * 4); double ph = 0; for (int i = 0; i < SR * 4; i++) { bool on = (i / SR) % 2 == 0; ph += 880. / SR; x[(size_t)i] = on ? .3f * (float)sin(2 * M_PI * ph) + .02f * N(rg) : .04f * N(rg); } mk(A, 1, x); ck(breath(A, B, .8f, pg), "breath"); auto y = rd(B); ck(y.size() == x.size(), "breath length"); double n0 = rms(x, 5000, 45000), n1 = rms(y, 5000, 45000), b0 = rms(x, 60000, 90000), b1 = rms(y, 60000, 90000); ck(fabs(20 * log10(n1 / n0)) < .2, "note kept", 20 * log10(n1 / n0)); ck(20 * log10(b1 / b0) < -15, "breath cut", 20 * log10(b1 / b0)); }
    // 조각 합치기: 이펙트 없이 그대로 이어지는지
    { mk(A, 1, sine(440, 2, .5f)); RenderOpt ro; ro.format = "wav24"; ro.only = 1; ro.from = 4800; ro.to = 100800; ck(renderMix("M 1 0 0 0 0 0\nB 120 4\nT 1 1 0 0 0 1\nC " + A + " 4800 0 48000 1 0 0\nC " + A + " 52800 48000 48000 0.5 0 0\n", B, ro, pg, err), "join"); auto y = rd(B); ck(y.size() == 96000, "join length", y.size()); double p = rms(y, 10000, 40000), q = rms(y, 58000, 90000); ck(fabs(p - .3536) < .004 && fabs(q - .1768) < .003, "join level", p); }
    // 드럼
    { ck(drums(B, "2000000020000000/0000200000002000/00/1010101010101010/00/00/00/00", 0, 120, 4, 2, 0, pg), "drums"); auto y = rd(B); ck(y.size() == 192000, "drum length", (double)y.size()); double k = rms(y, 0, 4000), q = rms(y, 20000, 23900); ck(k > .15 && k > q * 5, "kick on the beat", k); for (int kit = 0; kit < 3; kit++) for (int w = 0; w < 8; w++) { std::string p; for (int i = 0; i < 8; i++) p += std::string(i == w ? "2000000000000000" : "0") + "/"; drums(B, p, kit, 120, 4, 1, 0, pg); auto z = rd(B); double m = 0; for (float f : z) m = std::max(m, (double)fabsf(f)); ck(m > .1 && m < .99, "drum hit", m); } }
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
      Engine::Play q; q.from = 0; q.loopA = 0; q.loopB = 9600; e.play(q); for (int k = 0; k < 200; k++) run(192, false); ck(e.position() < 9700 && e.isPlaying(), "loop", (double)e.position()); 
      // 듣던 중에 다른 곳을 눌러도, 이펙트를 바꿔도 죽지 않는다
      { std::atomic<bool> go{true}; std::thread au([&] { while (go) { run(192, false); std::this_thread::sleep_for(std::chrono::microseconds(700)); } }); e.monTrack = 1; e.monitor = true;
        for (int k = 0; k < 40; k++) { std::string f; if (k % 3) f += "F 1 verb 1 0.4 1 0.5 6000 " + std::to_string(k % 4) + "\n"; if (k % 2) f += "F 2 plate 1 1 0.5 1 0 0.3\n"; if (k % 5) f += "F 3 echo " + std::to_string(k % 2) + " 0.3 200 0.4 0.4 0\n"; e.setState("M 1 0 0 0 0 0\nB 120 4\nT 1 1 0 0 0 1\n" + f + "C " + A + " 0 0 192000 1 0 0\n"); if (k % 4 == 0) { q.from = k * 1000; q.loopA = q.loopB = -1; e.play(q); } std::this_thread::sleep_for(std::chrono::milliseconds(8)); } ck(e.isPlaying(), "seek and swap while playing"); go = false; au.join(); }
      e.stop(); for (int k = 0; k < 40; k++) run(192, false); ck(!e.isPlaying(), "stop"); }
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
