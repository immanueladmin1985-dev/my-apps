// 이펙트 두 번째 묶음. 값의 순서는 화면의 js/fxdefs.js 와 같아야 한다.
#include "fxkit.h"

namespace rs {
static const float TAU = 2 * (float)M_PI;
static inline float cl(float v, float a, float b) { return v < a ? a : v > b ? b : v; }
static inline int pick(float v, int n) { int i = (int)(v + 0.5f); return i < 0 ? 0 : i >= n ? n - 1 : i; }
struct Rnd { uint32_t s = 0x9e3779b9u; inline uint32_t u() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return s; } inline float f() { return (float)(u() >> 8) / 16777216.f; } inline float n() { return f() * 2 - 1; } };
struct Lp1 { float z = 0, k = 1; void hz(float f) { k = 1 - expf(-TAU * f / SR); } inline float run(float x) { z += (x - z) * k; return z; } };
// 소리 크기를 따라가는 것
struct Env { float e = 0, a, r; Env(float at, float rl) : a(env1(at)), r(env1(rl)) {} inline float run(float x) { x = fabsf(x); e += (x - e) * (x > e ? a : r); return e; } };
// 상태 변수 필터
struct Svf {
    float s1 = 0, s2 = 0, lp = 0, bp = 0, hp = 0, g = 0.1f, k = 1, a = 1;
    void set(float hz, float q) { g = tanf((float)M_PI * cl(hz, 20, 20000) / SR); k = 1 / q; a = 1 / (1 + g * (g + k)); }
    inline void run(float x) { hp = (x - (g + k) * s1 - s2) * a; bp = g * hp + s1; s1 = g * hp + bp; lp = g * bp + s2; s2 = g * bp + lp; }
};
// 소리가 나는 동안만 잡음을 얹는다. 멎으면 조금 뒤 함께 사라진다
struct Life { float g = 0; int hold = 0; inline float run(float x) { if (fabsf(x) > 0.0015f) hold = 36000; else if (hold > 0) hold--; g += ((hold > 0 ? 1.f : 0.f) - g) * (hold > 0 ? 0.0008f : 0.00012f); return g; } };

// 한 번에 한 음만 나는 소리의 높이를 바로바로 찾는다
struct Tracker {
    static constexpr int W = 512, L = 300, HOP = 256;
    float buf[W + L + 8] = {}, in = 0, hz = 0, clear = 0, last[3] = {0, 0, 0}; int fill = 0, half = 0, li = 0; Biquad lp, hp;
    Tracker() { lp.lp(5000); hp.hp(70); }
    inline void put(float x) {
        x = hp.run(lp.run(x, 0), 0);
        if (half ^= 1) return;
        memmove_(x); if (++fill >= HOP / 2) { fill = 0; find(); }
    }
private:
    std::vector<float> ring = std::vector<float>(2048, 0.f); unsigned w = 0;
    void memmove_(float x) { ring[w++ & 2047] = x; }
    void find() {
        const int N = W + L; float e0 = 0;
        for (int i = 0; i < N; i++) buf[i] = ring[(w - (unsigned)N + (unsigned)i) & 2047];
        for (int i = L; i < N; i++) e0 += buf[i] * buf[i];
        if (e0 < 2e-4f) { clear = 0; return; }
        float r[L + 1], e = e0, top = 0;
        for (int t = 1; t <= L; t++) {
            e += buf[L - t] * buf[L - t] - buf[N - t] * buf[N - t];
            float s = 0; for (int i = L; i < N; i++) s += buf[i] * buf[i - t];
            r[t] = 2 * s / (e0 + e + 1e-9f);
        }
        int t = 5; while (t < L && r[t] > 0 && r[t] <= r[t - 1]) t++;
        for (int i = t; i < L; i++) if (r[i] > top && r[i] >= r[i - 1] && r[i] >= r[i + 1]) top = r[i];
        for (; t < L; t++) if (r[t] > top * 0.9f && r[t] >= r[t - 1] && r[t] >= r[t + 1]) break;
        clear = top; if (top < 0.6f || t >= L) return;
        float a = r[t - 1], b = r[t], c = r[t + 1], d = a - 2 * b + c, f = 24000.f / ((float)t + (fabsf(d) > 1e-9f ? 0.5f * (a - c) / d : 0.f));
        last[li++ % 3] = f; float x = last[0], y = last[1], z = last[2];
        hz = std::max(std::min(x, y), std::min(std::max(x, y), z)); if (hz <= 0) hz = f;
    }
};

// ───────── 울림
struct Shimmer : Fx {
    Fdn v; Shifter s; Biquad lo, hi; float mix = .3f, up = .5f, ratio = 2, fl = 0, fr = 0;
    Shimmer() { snap = 1u << 4; lo.lp(7000); hi.hp(300); }
    void set(const float *p) override { mix = p[0]; up = p[2] * 0.75f; v.set(0.35f + p[1] * 0.55f, p[3], 1); static const float R[3] = {2, 1.498307f, 0.5f}; ratio = R[pick(p[4], 3)]; }
    double tail() const override { return 1.5 + v.rt * 1.8; }
    void run(float *l, float *r, int n) override {
        float w = mix * 1.5f, dry = 1.f - mix * 0.35f;
        for (int i = 0; i < n; i++) {
            float a, b; v.run(l[i] * 0.8f + fl, r[i] * 0.8f + fr, a, b);
            s.put(a, b); float x, y; s.get(ratio, x, y);
            fl = tanhf(hi.run(lo.run(x, 0), 0) * up); fr = tanhf(hi.run(lo.run(y, 1), 1) * up);
            l[i] = l[i] * dry + (a + x * up * 0.7f) * w; r[i] = r[i] * dry + (b + y * up * 0.7f) * w;
        }
    }
};
// 용수철: 늘여 놓은 전대역 통과 필터를 길게 이으면 낮은 소리가 늦게 와서 또로롱 하는 울림이 된다
struct Spring : Fx {
    static constexpr int M = 90, K = 5;
    struct One { float z[M][K] = {}, y = 0, dc = 0; int k = 0; Delay d{8192}; Biquad lp; };
    One s[2]; float mix = .3f, fb = .7f, len = 2200, ph = 0;
    Spring() { for (auto &o : s) o.lp.lp(4200, 0.9); }
    void set(const float *p) override { mix = p[0]; fb = 0.45f + p[1] * 0.42f; len = 1300 + p[2] * 2600; for (auto &o : s) o.lp.lp(1800 + p[3] * 4200, 0.9); }
    double tail() const override { return 0.6 + len / SR * 6.9 / -log(fb); }
    void run(float *l, float *r, int n) override {
        float *x[2] = {l, r};
        for (int i = 0; i < n; i++) {
            ph += 0.7f / SR; if (ph >= 1) ph -= 1;
            for (int c = 0; c < 2; c++) {
                One &o = s[c]; float in = x[c][i], v = o.lp.run(in * 0.6f - o.y * fb, 0), *z;
                for (int q = 0; q < M; q++) { z = &o.z[q][o.k]; float y = -0.62f * v + *z; *z = v + 0.62f * y; v = y; }
                if (++o.k >= K) o.k = 0;
                o.d.put(v + 1e-20f); o.y = o.d.at(len * (c ? 1.13f : 1.f) + 5 * tri(ph));
                o.dc += (o.y - o.dc) * 0.02f; x[c][i] = in * (1 - mix * 0.35f) + (o.y - o.dc) * mix * 1.9f;
            }
        }
    }
};
// 연주하는 동안은 울림이 물러나고, 쉬면 피어난다
struct DuckVerb : Fx {
    Fdn v; Env e{8, 260}; float mix = .4f, duck = .7f;
    DuckVerb() { snap = 1u << 4; }
    void set(const float *p) override { mix = p[0]; duck = p[2]; v.set(p[1], p[3], pick(p[4], 4)); }
    double tail() const override { return 0.3 + v.rt; }
    void run(float *l, float *r, int n) override {
        float w = mix * 2.2f;
        for (int i = 0; i < n; i++) {
            float g = 1 - duck * std::min(1.f, e.run(std::max(fabsf(l[i]), fabsf(r[i]))) * 9), a, b; v.run(l[i], r[i], a, b);
            l[i] = l[i] * (1 - mix * 0.2f) + a * w * g; r[i] = r[i] * (1 - mix * 0.2f) + b * w * g;
        }
    }
};
// 잔향이 서서히 커지다 뚝 끊긴다
struct Bloom : Fx {
    static constexpr int T = 24; Delay d[2] = {Delay(65536), Delay(65536)}; float mix = .4f, len = 24000, tl[2][T], g[T]; Lp1 lp[2]; float ap[2][2][1024] = {}; int k = 0;
    Bloom() { Rnd q; for (auto &c : tl) for (int i = 0; i < T; i++) c[i] = ((float)i + 0.2f + q.f() * 0.75f) / T; for (int i = 0; i < T; i++) g[i] = (q.f() < 0.5f ? -1.f : 1.f) * powf((float)(i + 1) / T, 1.6f) * 0.36f; }
    void set(const float *p) override { mix = p[0]; len = cl(p[1], 100, 1300) * SR / 1000.f; for (auto &q : lp) q.hz(p[2]); }
    double tail() const override { return len / SR + 0.2; }
    void run(float *l, float *r, int n) override {
        float *x[2] = {l, r}; static const int A[2][2] = {{313, 743}, {401, 887}};
        for (int i = 0; i < n; i++, k++) for (int c = 0; c < 2; c++) {
            float v = x[c][i]; for (int q = 0; q < 2; q++) { float &z = ap[c][q][(k - A[c][q]) & 1023], o = z - 0.6f * v; ap[c][q][k & 1023] = v + 0.6f * o; v = o; }
            d[c].put(v); float s = 0; for (int q = 0; q < T; q++) s += d[c].at(tl[c][q] * len) * g[q];
            x[c][i] = x[c][i] * (1 - mix * 0.5f) + lp[c].run(s) * mix * 1.3f;
        }
    }
};

// ───────── 메아리
struct RevEcho : Fx {
    Delay d[2] = {Delay(262144), Delay(262144)}; float mix = .5f, len = 24000, fb = .3f, y[2] = {0, 0}, ph = 0, now = 24000; Lp1 lp[2];
    void set(const float *p) override { mix = p[0]; len = cl(p[1], 60, 2600) * SR / 1000.f; fb = std::min(0.85f, p[2]); for (auto &q : lp) q.hz(1200 + p[3] * p[3] * 14000); }
    double tail() const override { return len / SR * 2 * (1 + (fb > 0.05f ? 5 / -log(fb) : 0)) + 0.1; }
    void run(float *l, float *r, int n) override {
        float *x[2] = {l, r};
        for (int i = 0; i < n; i++) {
            if (ph >= 1) { ph -= 1; now = len; }
            float p2 = ph + 0.5f; if (p2 >= 1) p2 -= 1;
            float w1 = sinf((float)M_PI * ph), w2 = sinf((float)M_PI * p2);
            for (int c = 0; c < 2; c++) { d[c].put(x[c][i] + y[c] * fb); float o = d[c].at(ph * now * 2) * w1 * w1 + d[c].at(p2 * now * 2) * w2 * w2; y[c] = lp[c].run(o); x[c][i] = x[c][i] * (1 - mix * 0.7f) + y[c] * mix * 1.3f; }
            ph += 1 / now;
        }
    }
};
struct DuckEcho : Fx {
    Delay d[2] = {Delay(131072), Delay(131072)}; Env e{6, 220}; float mix = .4f, ms = 400, now = -1, fb = .4f, duck = .8f; Lp1 lp[2];
    void set(const float *p) override { mix = p[0]; ms = std::min(2600.f, p[1]); if (now < 0) now = ms; fb = std::min(.9f, p[2]); duck = p[3]; for (auto &q : lp) q.hz(1200 + p[4] * p[4] * 14000); }
    double tail() const override { return ms / 1000.0 * (fb > 0.02f ? std::min(24.0, 6.9 / -log(fb)) : 1.2) + 0.1; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            now += (ms - now) * 0.0004f; float t = now * SR / 1000.f - 1, a = lp[0].run(d[0].at(t)), b = lp[1].run(d[1].at(t));
            float g = mix * 1.5f * (1 - duck * std::min(1.f, e.run(std::max(fabsf(l[i]), fabsf(r[i]))) * 9));
            d[0].put(l[i] * 0.8f + b * fb); d[1].put(r[i] * 0.5f + a * fb); l[i] += a * g; r[i] += b * g;
        }
    }
};
// 여섯 갈래로 나뉜 박자 메아리
struct TapEcho : Fx {
    Delay d[2] = {Delay(262144), Delay(262144)}; float mix = .4f, unit = 125, now = -1, fb = 0, wide = .8f; int pat = 0; Lp1 lp[2], fl;
    TapEcho() { snap = 1u << 2; fl.hz(3800); }
    void set(const float *p) override { mix = p[0]; unit = std::min(300.f, p[1]); if (now < 0) now = unit; pat = pick(p[2], 4); fb = std::min(.7f, p[3]); for (auto &q : lp) q.hz(1200 + p[4] * p[4] * 14000); wide = p[5]; }
    double tail() const override { return unit * 16 / 1000.0 * (fb > 0.05f ? 1 + 4 / -log(fb) : 1) + 0.1; }
    void run(float *l, float *r, int n) override {
        static const float T[4][6] = {{1, 2, 3, 4, 6, 8}, {3, 6, 8, 11, 14, 16}, {2, 3, 5, 6, 8, 12}, {4, 7, 8, 12, 15, 16}}, G[6] = {.62f, .8f, .5f, .66f, .42f, .5f}, P[6] = {-1, 1, -.4f, .5f, -.8f, .8f};
        for (int i = 0; i < n; i++) {
            now += (unit - now) * 0.0004f; float u = now * SR / 1000.f, a = 0, b = 0, last = 0;
            for (int k = 0; k < 6; k++) { float m = (d[0].at(T[pat][k] * u - 1) + d[1].at(T[pat][k] * u - 1)) * 0.5f * G[k], q = P[k] * wide; a += m * std::min(1.f, 1 - q); b += m * std::min(1.f, 1 + q); if (k == 5) last = m; }
            float f = fl.run(last) * fb * 1.6f; d[0].put(l[i] + f); d[1].put(r[i] + f);
            l[i] += lp[0].run(a) * mix * 1.2f; r[i] += lp[1].run(b) * mix * 1.2f;
        }
    }
};
// 소리를 잘게 부순 알갱이를 흩뿌린다
struct Grain : Fx {
    static constexpr int G = 14; struct One { float at = 0, rate = 1, gl = 0, gr = 0; int n = 0, len = 1; bool rev = false; };
    std::vector<float> b = std::vector<float>(131072, 0.f); unsigned w = 0; One g[G]; Rnd q; float mix = .5f, size = 90, far = .4f, fb = .2f, next = 0, y = 0; int pit = 0; Fdn v;
    Grain() { snap = 1u << 3; v.set(0.4f, 7000, 1); }
    void set(const float *p) override { mix = p[0]; size = p[1]; far = p[2]; pit = pick(p[3], 4); fb = p[4] * 0.6f; }
    double tail() const override { return 2.5 + far * 1.6 * (1 + fb * 4); }
    inline float rd(float d) const { int i = (int)d; float f = d - (float)i; return b[(w - 1 - (unsigned)i) & 131071] * (1 - f) + b[(w - 2 - (unsigned)i) & 131071] * f; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            b[w++ & 131071] = (l[i] + r[i]) * 0.5f + tanhf(y) * fb;
            if (--next <= 0) {
                next = size * SR / 1000.f / 5 * (0.6f + q.f() * 0.8f);
                for (auto &o : g) if (o.n <= 0) {
                    o.len = o.n = (int)(size * SR / 1000.f * (0.7f + q.f() * 0.6f)); float x = q.f(); o.rate = pit == 0 ? 1 : pit == 1 ? (x < .55f ? 1 : 2) : pit == 2 ? (x < .55f ? 1 : .5f) : (x < .35f ? 1 : x < .6f ? 2 : x < .8f ? 1.498307f : .5f);
                    o.at = 200 + (float)o.len * std::max(0.f, o.rate - 1) + q.f() * far * 72000; float pan = q.f(); o.gl = sqrtf(1 - pan) * 0.55f; o.gr = sqrtf(pan) * 0.55f; break;
                }
            }
            float a = 0, c = 0;
            for (auto &o : g) if (o.n > 0) { float e = sinf((float)M_PI * (float)o.n / (float)o.len), s = rd(o.at) * e * e; o.at += 1 - o.rate; a += s * o.gl; c += s * o.gr; o.n--; }
            y = (a + c) * 0.7f; float va, vb; v.run(a, c, va, vb); a += va * 0.6f; c += vb * 0.6f;
            l[i] = l[i] * (1 - mix * 0.7f) + a * mix * 1.3f; r[i] = r[i] * (1 - mix * 0.7f) + c * mix * 1.3f;
        }
    }
};

// ───────── 음색
struct Tilt : Fx {
    Biquad a, b; bool on = false;
    void set(const float *p) override { on = fabsf(p[0]) > 0.05f; a.shelf(p[1], -p[0], false); b.shelf(p[1], p[0], true); }
    void run(float *l, float *r, int n) override { if (on) for (int i = 0; i < n; i++) { l[i] = b.run(a.run(l[i], 0), 0); r[i] = b.run(a.run(r[i], 1), 1); } }
};
// 높은 쪽만 골라 배음을 만들어 얹는다. 작은 소리에도 같은 만큼 듣게 크기를 맞춘다
struct Exciter : Fx {
    Biquad h, h2; Env e{2, 80}; float amt = .4f;
    void set(const float *p) override { h.hp(p[0], 0.7071); h2.hp(p[0] * 1.3, 0.7071); amt = p[1]; }
    void run(float *l, float *r, int n) override {
        float *x[2] = {l, r};
        for (int i = 0; i < n; i++) { float a[2] = {h.run(l[i], 0), h.run(r[i], 1)}, v = e.run(std::max(fabsf(a[0]), fabsf(a[1]))) + 1e-5f; for (int c = 0; c < 2; c++) { float t = a[c] / v; x[c][i] += h2.run((tanhf(t * 2.5f + 0.5f) - 0.4621f) * v, c) * amt * 1.1f; } }
    }
};
// 한 곳이 유난히 튀어나올 때만 그만큼 누른다
struct Tame : Fx {
    Svf f[2]; Env a{3, 90}, b{8, 200}; float amt = .6f, g = 0;
    void set(const float *p) override { for (auto &q : f) q.set(p[0], 1.1f); amt = p[1]; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            f[0].run(l[i]); f[1].run(r[i]); float v = a.run(std::max(fabsf(f[0].bp), fabsf(f[1].bp))), w = b.run(std::max(fabsf(l[i]), fabsf(r[i]))) + 1e-5f, t = cl((v / w - 0.1f) * 3, 0, 1) * amt;
            g += (t - g) * 0.004f; l[i] -= f[0].bp * f[0].k * g; r[i] -= f[1].bp * f[1].k * g;
        }
    }
};
struct AutoFilter : Fx {
    Svf f[2]; float per = 1000, lo = 300, dep = .7f, q = 2, ph = 0; int type = 0; unsigned k = 0;
    AutoFilter() { snap = 1u << 4; }
    void set(const float *p) override { per = std::max(30.f, p[0]); lo = p[1]; dep = p[2]; q = p[3]; type = pick(p[4], 3); }
    void run(float *l, float *r, int n) override {
        float *x[2] = {l, r};
        for (int i = 0; i < n; i++) {
            if ((k++ & 7) == 0) for (int c = 0; c < 2; c++) f[c].set(std::min(16000.f, lo * powf(2.f, dep * 5 * (0.5f - 0.5f * cosf(TAU * ph + (float)c * 0.5f)))), q);
            ph += 1000.f / per / SR; if (ph >= 1) ph -= 1;
            for (int c = 0; c < 2; c++) { f[c].run(x[c][i]); x[c][i] = type == 0 ? f[c].lp : type == 1 ? f[c].bp * 1.4f : f[c].hp; }
        }
    }
};
// 입 모양(아 에 이 오 우)을 흉내 낸 세 봉우리
struct Vowel : Fx {
    Svf f[2][3]; float v = 0, mv = 0, per = 1000, mix = .7f, ph = 0; unsigned k = 0; float g[3] = {1, .6f, .3f};
    void set(const float *p) override { v = p[0]; mv = p[1]; per = std::max(60.f, p[2]); mix = p[3]; }
    void run(float *l, float *r, int n) override {
        static const float F[5][3] = {{800, 1250, 2700}, {500, 1850, 2550}, {300, 2350, 3100}, {480, 880, 2500}, {330, 750, 2400}}; float *x[2] = {l, r};
        for (int i = 0; i < n; i++) {
            if ((k++ & 15) == 0) {
                float t = cl(v + mv * 2 * sinf(TAU * ph), 0, 3.999f); int a = (int)t; t -= (float)a;
                for (int q = 0; q < 3; q++) for (auto &c : f) c[q].set(F[a][q] * powf(F[a + 1][q] / F[a][q], t), 7);
            }
            ph += 1000.f / per / SR; if (ph >= 1) ph -= 1;
            for (int c = 0; c < 2; c++) { float o = 0; for (int q = 0; q < 3; q++) { f[c][q].run(x[c][i]); o += f[c][q].bp * g[q]; } x[c][i] += (o * 0.36f - x[c][i]) * mix; }
        }
    }
};
// 정한 음에서 함께 울리는 관
struct Pipe : Fx {
    Delay d[2] = {Delay(4096), Delay(4096)}; Lp1 lp[2]; float t = 200, fb = .8f, mix = .4f, now = -1;
    void set(const float *p) override { t = SR / (220.f * powf(2.f, p[0] / 12)); if (now < 0) now = t; fb = 0.5f + p[1] * 0.485f; mix = p[3]; for (auto &q : lp) q.hz(1500 + p[2] * p[2] * 14000); }
    double tail() const override { return std::min(8.0, t / SR * 6.9 / -log(fb)) + 0.1; }
    void run(float *l, float *r, int n) override {
        float *x[2] = {l, r}, g = sqrtf(1 - fb * fb) * 1.0f;
        for (int i = 0; i < n; i++) { now += (t - now) * 0.002f; for (int c = 0; c < 2; c++) { float y = lp[c].run(d[c].at(now * (c ? 1.0015f : 1) - 1)); d[c].put(x[c][i] + y * fb); x[c][i] = x[c][i] * (1 - mix * 0.6f) + y * g * mix; } }
    }
};

// ───────── 음량
struct Punch : Fx {
    float a = 0, s = 0, out = 1; Env f{0.5f, 60}, m{25, 60}, q{25, 60}, w{25, 700}; float g = 1;
    void set(const float *p) override { a = p[0]; s = p[1]; out = db2g(p[2]); }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float x = std::max(fabsf(l[i]), fabsf(r[i])) + 1e-6f, d1 = 20 * log10f((f.run(x) + 1e-5f) / (m.run(x) + 1e-5f)), d2 = 20 * log10f((w.run(x) + 1e-5f) / (q.run(x) + 1e-5f));
            float t = db2g(cl(std::max(0.f, d1) * a * 1.6f + std::max(0.f, d2) * s * 1.1f, -24, 15)); g += (t - g) * 0.03f; l[i] *= g * out; r[i] *= g * out;
        }
    }
};
struct Bands3 : Fx {
    Biquad la[2], ha[2], lb[2], hb[2], cl_[2], ch[2]; Env e[3] = {{12, 220}, {8, 160}, {3, 110}}; float amt = .5f, g[3] = {1, 1, 1}, now[3] = {1, 1, 1};
    Bands3() { for (int k = 0; k < 2; k++) { la[k].lp(260); ha[k].hp(260); lb[k].lp(2600); hb[k].hp(2600); cl_[k].lp(2600); ch[k].hp(2600); } }
    void set(const float *p) override { amt = p[0]; for (int k = 0; k < 3; k++) g[k] = db2g(p[k + 1]); }
    void run(float *l, float *r, int n) override {
        static const float th[3] = {-30, -30, -36}; float *x[2] = {l, r};
        for (int i = 0; i < n; i++) {
            float b[3][2];
            for (int c = 0; c < 2; c++) {
                float lo = la[1].run(la[0].run(x[c][i], c), c), up = ha[1].run(ha[0].run(x[c][i], c), c);
                // 낮은 쪽도 같은 만큼 늦춰, 나눴다 합쳐도 음색이 변하지 않게 한다
                b[0][c] = cl_[1].run(cl_[0].run(lo, c), c) + ch[1].run(ch[0].run(lo, c), c);
                b[1][c] = lb[1].run(lb[0].run(up, c), c); b[2][c] = hb[1].run(hb[0].run(up, c), c);
            }
            x[0][i] = x[1][i] = 0;
            for (int k = 0; k < 3; k++) {
                float v = 20 * log10f(e[k].run(std::max(fabsf(b[k][0]), fabsf(b[k][1]))) + 1e-6f) - th[k], t = v > 0 ? db2g(-v * 0.7f * amt) : 1;
                now[k] += (t - now[k]) * 0.02f; float m = now[k] * g[k] * (1 + amt * 0.9f); x[0][i] += b[k][0] * m; x[1][i] += b[k][1] * m;
            }
        }
    }
};
// 천천히 크기를 재어 정한 크기로 맞춘다
struct Level : Fx {
    float want = 0.1f, amt = .8f, k = 0.00004f, e = 0, g = 1;
    void set(const float *p) override { want = db2g(p[0]); amt = p[1]; k = env1(p[2]); }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float x = (l[i] * l[i] + r[i] * r[i]) * 0.5f;
            // 쉬는 동안의 작은 소리까지 키우지 않게, 소리가 날 때만 잰다
            if (x > 1e-5f) { e += (x - e) * k * 2; float t = powf(want / sqrtf(e + 1e-7f), amt); g += (cl(t, 0.2f, 6) - g) * k; }
            l[i] *= g; r[i] *= g;
        }
    }
};
// 소리가 새로 날 때마다 처음을 지우고 서서히 키운다
struct Swell : Fx {
    Env f{1, 45}, q{30, 90}; float th = 2, ms = 250, mix = 1, g = 0, now = 0; int rest = 0;
    void set(const float *p) override { th = 1.15f + (1 - p[0]) * 3; ms = 40 + p[1] * p[1] * 1800; mix = p[2]; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float x = std::max(fabsf(l[i]), fabsf(r[i])), a = f.run(x), b = q.run(x); if (rest > 0) rest--;
            if (a > 0.004f && a > b * th && rest == 0) { g = 0; rest = 4800; } else g = std::min(1.f, g + 1000.f / ms / SR);
            now += (g * g * (3 - 2 * g) - now) * 0.01f; float m = 1 + (now - 1) * mix; l[i] *= m; r[i] *= m;
        }
    }
};

// ───────── 움직임
struct Rotary : Fx {
    Biquad lo[2], hi[2]; Delay d{2048}, dl{2048}; float hp = 0, lp = 0, hr = 0.8f, lr = 0.7f, ht = .8f, lt = .7f, dep = .7f, mix = 1, drv = 0;
    Rotary() { for (int k = 0; k < 2; k++) { lo[k].lp(800); hi[k].hp(800); } snap = 1; }
    void set(const float *p) override { bool f = p[0] > 0.5f; ht = f ? 6.7f : 0.8f; lt = f ? 5.7f : 0.67f; dep = p[1]; drv = p[2]; mix = p[3]; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float x = (l[i] + r[i]) * 0.5f; if (drv > 0.01f) { float k = 1 + drv * 6; x = tanhf(x * k) / powf(k, 0.6f); }
            // 빠르기를 바꾸면 무거운 스피커처럼 서서히 따라온다
            hr += (ht - hr) * 0.00003f; lr += (lt - lr) * 0.000012f; hp += hr / SR; if (hp >= 1) hp -= 1; lp += lr / SR; if (lp >= 1) lp -= 1;
            d.put(hi[1].run(hi[0].run(x, 0), 0)); dl.put(lo[1].run(lo[0].run(x, 0), 0));
            float s = sinf(TAU * hp), c = cosf(TAU * hp), t = sinf(TAU * lp), u = cosf(TAU * lp);
            float a = d.at(40 + 34 * dep * (1 + s)) * (1 - dep * 0.42f * (1 - c)), b = d.at(40 + 34 * dep * (1 - s)) * (1 - dep * 0.42f * (1 + c));
            a += dl.at(40 + 10 * dep * (1 + t)) * (1 - dep * 0.2f * (1 - u)); b += dl.at(40 + 10 * dep * (1 - t)) * (1 - dep * 0.2f * (1 + u));
            l[i] += (a * 1.2f - l[i]) * mix; r[i] += (b * 1.2f - r[i]) * mix;
        }
    }
};
// 높이를 아주 조금씩 밀어 되먹이면, 끝없이 올라가거나 내려가는 물결이 된다
struct Barber : Fx {
    struct Hil { double x[2][4][2] = {}, y[2][4][2] = {}, z = 0; void run(double in, double &re, double &im) {
        static const double A[2][4] = {{0.6923878, 0.9360654322959, 0.9882295226860, 0.9987488452737}, {0.4021921162426, 0.8561710882420, 0.9722909545651, 0.9952884791278}}; double o[2];
        for (int k = 0; k < 2; k++) { double v = in; for (int q = 0; q < 4; q++) { double a = A[k][q] * A[k][q], w = a * (v + y[k][q][1]) - x[k][q][1]; x[k][q][1] = x[k][q][0]; x[k][q][0] = v; y[k][q][1] = y[k][q][0]; y[k][q][0] = w; v = w; } o[k] = v; }
        re = z; z = o[0]; im = o[1]; } };
    Hil h[2]; Delay d[2] = {Delay(1024), Delay(1024)}; float rate = .3f, fb = .5f, mix = .5f, y[2] = {0, 0}; double ph = 0;
    void set(const float *p) override { rate = p[0]; fb = std::min(.85f, p[1]); mix = p[2]; }
    void run(float *l, float *r, int n) override {
        float *x[2] = {l, r};
        for (int i = 0; i < n; i++) {
            ph += rate / SR; ph -= floor(ph); double c = cos(2 * M_PI * ph), s = sin(2 * M_PI * ph), re, im;
            for (int q = 0; q < 2; q++) { d[q].put(x[q][i] + y[q] * fb); h[q].run(d[q].at(q ? 63.f : 48.f) + 1e-18, re, im); y[q] = (float)(re * c - im * s); x[q][i] = x[q][i] * (1 - mix * 0.5f) + y[q] * mix; }
        }
    }
    double tail() const override { return 0.4; }
};
struct HarmTrem : Fx {
    Biquad lo, hi; float per = 250, dep = .7f, ph = 0;
    void set(const float *p) override { per = std::max(30.f, p[0]); dep = p[1]; lo.lp(p[2], 0.5); hi.hp(p[2], 0.5); }
    void run(float *l, float *r, int n) override {
        float *x[2] = {l, r};
        for (int i = 0; i < n; i++) { float s = sinf(TAU * ph) * dep; ph += 1000.f / per / SR; if (ph >= 1) ph -= 1; for (int c = 0; c < 2; c++) { float v = x[c][i], a = lo.run(v, c), b = hi.run(v, c); x[c][i] = a * (1 + s) - b * (1 - s); } }
    }
};
struct Slicer : Fx {
    float unit = 125, dep = 1, sm = .3f, ph = 0, g = 1; int pat = 0;
    Slicer() { snap = 1u << 1; }
    void set(const float *p) override { unit = std::max(20.f, p[0]); pat = pick(p[1], 6); dep = p[2]; sm = 0.0008f + (1 - p[3]) * (1 - p[3]) * 0.03f; }
    void run(float *l, float *r, int n) override {
        static const char *P[6] = {"1010101010101010", "1011101110111011", "1001001010010010", "1101101011011010", "1111000011110000", "1110111011101010"};
        for (int i = 0; i < n; i++) { ph += 1000.f / unit / SR; if (ph >= 16) ph -= 16; float t = P[pat][(int)ph & 15] == '1' && ph - floorf(ph) < 0.92f ? 1 : 1 - dep; g += (t - g) * sm; l[i] *= g; r[i] *= g; }
    }
};
// 머리 둘레를 도는 소리. 뒤로 가면 조금 어두워진다
struct Orbit : Fx {
    Delay d{256}; Lp1 a, b, k; float per = 8, far = .5f, mix = 1, ph = 0;
    Orbit() { k.hz(2600); }
    void set(const float *p) override { per = std::max(0.5f, p[0]); far = p[1]; mix = p[2]; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float x = (l[i] + r[i]) * 0.5f, s = sinf(TAU * ph), c = cosf(TAU * ph); ph += 1 / per / SR; if (ph >= 1) ph -= 1;
            float back = (0.5f - 0.5f * c) * far; x += (k.run(x) - x) * back * 0.9f; x *= 1 - back * 0.35f; d.put(x);
            float ol = d.at(16 + 15 * s), or_ = d.at(16 - 15 * s), hl = a.run(ol), hr = b.run(or_); a.k = b.k = 0.25f;
            // 먼 쪽 귀는 높은 소리가 먼저 줄어든다
            float gl = std::max(0.f, s), gr = std::max(0.f, -s); ol += (hl - ol) * gl; or_ += (hr - or_) * gr; ol *= 1 - 0.62f * gl; or_ *= 1 - 0.62f * gr;
            l[i] += (ol * 1.4f - l[i]) * mix; r[i] += (or_ * 1.4f - r[i]) * mix;
        }
    }
};

// ───────── 거칠기
struct Vinyl : Fx {
    Delay d[2] = {Delay(4096), Delay(4096)}; Biquad h, lo, cr; Rnd q; Life lf; Lp1 hs; float wow = .3f, dust = .4f, old = .5f, ph = 0, p2 = 0, pop = 0;
    void set(const float *p) override { wow = p[0]; dust = p[1]; old = p[2]; h.hp(30 + old * old * 330); lo.lp(17000 - old * 12000); cr.hp(1400); hs.hz(5000); }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            d[0].put(l[i]); d[1].put(r[i]); ph += 0.556f / SR; if (ph >= 1) ph -= 1; p2 += 4.3f / SR; if (p2 >= 1) p2 -= 1;
            float t = 420 + wow * (300 * sinf(TAU * ph) + 7 * sinf(TAU * p2)), a = d[0].at(t), b = d[1].at(t), g = lf.run(std::max(fabsf(a), fabsf(b)));
            float m = (a + b) * 0.5f, w = 1 - old * 0.8f; a = m + (a - m) * w; b = m + (b - m) * w;
            pop *= 0.86f; if (q.f() < 0.00006f + dust * 0.00035f) pop += q.n() * (q.f() < 0.08f ? 0.5f : 0.12f);
            float z = (cr.run(pop, 0) * 0.7f + hs.run(q.n()) * 0.006f) * dust * g;
            l[i] = lo.run(h.run(a, 0), 0) + z; r[i] = lo.run(h.run(b, 1), 1) + z * 0.8f;
        }
    }
    double tail() const override { return 1.4; }
};
// 두 배로 촘촘히 셈해 지저분한 배음을 줄인다
struct Fuzz : Fx {
    bool oct; Biquad pre, tone, dc; float k = 20, m = 1, mix = 1, gate = 0, z[2] = {0, 0}; Env e{2, 60}; float g = 1;
    explicit Fuzz(bool o) : oct(o) { pre.hp(110); dc.hp(30); }
    void set(const float *p) override { k = 3 + p[0] * p[0] * 70; m = (oct ? 0.44f : 0.17f) + 0.05f * (1 - p[0]); tone.lp(900 + p[1] * p[1] * 9000, 0.8); mix = p[2]; }
    inline float sh(float x) const { if (oct) x = fabsf(x) * 1.6f - 0.06f; x = x * k + 0.12f; return x > 0 ? 1 - expf(-x) : -tanhf(-x * 0.8f) * 0.9f; }
    void run(float *l, float *r, int n) override {
        float *x[2] = {l, r};
        for (int i = 0; i < n; i++) {
            float v = e.run(std::max(fabsf(l[i]), fabsf(r[i]))), t = v > 0.004f ? 1.f : v / 0.004f; g += (t * t - g) * 0.01f;
            for (int c = 0; c < 2; c++) { float a = pre.run(x[c][i], c), y = (sh((a + z[c]) * 0.5f) + sh(a)) * 0.5f; z[c] = a; y = tone.run(dc.run(y, c), c) * m * g; x[c][i] += (y - x[c][i]) * mix; }
        }
    }
};
// 확성기와 무전기
struct Horn : Fx {
    bool radio; Biquad h[2], lo[2], pk; float k = 6, m = 1, mix = 1, nz = .3f, hold = 0, ph = 1, s = 0, click = 0; Env e{3, 120}; Rnd q; Life lf; Delay d{4096}; bool was = false;
    explicit Horn(bool r) : radio(r) { for (int i = 0; i < 2; i++) { h[i].hp(r ? 420 : 520); lo[i].lp(r ? 2700 : 4200); } pk.peak(r ? 1500 : 1900, 1.6, r ? 5 : 9); }
    void set(const float *p) override { k = 2 + p[0] * 26; m = 1 / powf(k, 0.62f); nz = p[1]; mix = p[2]; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float x = (l[i] + r[i]) * 0.5f, v = e.run(x); x = pk.run(h[1].run(h[0].run(x, 0), 0), 0); x = tanhf(x * k) * m;
            if (radio) {
                ph += 0.21f; if (ph >= 1) { ph -= 1; s = roundf(x * 40) / 40; } x = s; bool on = v > 0.006f; if (on != was) { was = on; click = on ? 0.5f : 1; } click *= 0.9995f;
                x += q.n() * nz * (0.05f * lf.run(v) + 0.2f * click * lf.g);
            } else { x += d.at(3900) * nz * 0.5f; d.put(x); }
            x = lo[1].run(lo[0].run(x, 0), 0); l[i] += (x - l[i]) * mix; r[i] += (x - r[i]) * mix;
        }
    }
    double tail() const override { return radio ? 1.6 : 0.6; }
};

// ───────── 소리 바꾸기
// 곡의 조에 맞춰, 부는 음마다 알맞은 간격의 화음을 붙인다
struct Harmony : Fx {
    Tracker t; Shifter a, b; int kind[2] = {2, 0}, key = 0, scale = 0; float g[2] = {.7f, .7f}, dry = 1, wide = .7f, ra = 1, rb = 1; int note = -1; unsigned k = 0; Lp1 lp[4];
    Harmony() { snap = 0x33 | 1u << 6; for (auto &q : lp) q.hz(9000); }
    void set(const float *p) override { static const int K[7] = {0, 2, 4, 5, 7, -5, -2}; kind[0] = K[pick(p[0], 7)]; kind[1] = K[pick(p[1], 7)]; g[0] = g[1] = p[2]; dry = p[3]; key = pick(p[4], 12); scale = pick(p[5], 3); wide = p[6] * 0.6f; }
    float ratio(int deg) const {
        if (deg == 7) return 2;
        if (note < 0) return deg == 2 ? 1.259921f : deg == 4 ? 1.498307f : deg == 5 ? 1.681793f : deg == -5 ? 0.594604f : 0.793701f;
        static const int M[2][7] = {{0, 2, 4, 5, 7, 9, 11}, {0, 2, 3, 5, 7, 8, 10}}; int rel = ((note - key) % 12 + 12) % 12, sc = scale == 1, at = 0; if (scale == 2) return powf(2.f, (deg == 2 ? 4 : deg == 4 ? 7 : deg == 5 ? 9 : deg == -5 ? -8 : -3) / 12.f);
        for (int i = 0; i < 7; i++) if (M[sc][i] <= rel) at = i;
        int to = at + deg, oct = to < 0 ? -1 : to / 7; to -= oct * 7; return powf(2.f, (float)(M[sc][to] + 12 * oct - M[sc][at]) / 12);
    }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            t.put((l[i] + r[i]) * 0.5f);
            if ((k++ & 63) == 0 && t.clear > 0.7f && t.hz > 60) { float m = 69 + 12 * log2f(t.hz / 440); if (note < 0 || fabsf(m - (float)note) > 0.62f) note = (int)roundf(m); }
            float x[2] = {0, 0}, y[2] = {0, 0}, dl = l[i], dr = r[i]; a.put(dl, dr); b.put(dl, dr);
            if (kind[0]) { ra += (ratio(kind[0]) - ra) * 0.004f; a.get(ra, x[0], x[1]); } if (kind[1]) { rb += (ratio(kind[1]) - rb) * 0.004f; b.get(rb, y[0], y[1]); }
            float p = lp[0].run((x[0] + x[1]) * 0.5f) * g[0], q = lp[1].run((y[0] + y[1]) * 0.5f) * g[1];
            l[i] = dl * dry + p * (1 + wide) * 0.8f + q * (1 - wide) * 0.8f; r[i] = dr * dry + p * (1 - wide) * 0.8f + q * (1 + wide) * 0.8f;
        }
    }
};
struct Octave : Fx {
    Shifter a, b; Lp1 lp[2]; float dn = .5f, up = 0, dry = 1;
    Octave() { for (auto &q : lp) q.hz(3500); }
    void set(const float *p) override { dn = p[0]; up = p[1]; dry = p[2]; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float x = l[i], y = r[i], a1 = 0, a2 = 0, b1 = 0, b2 = 0; a.put(x, y); b.put(x, y); if (dn > 0.004f) a.get(0.5f, a1, a2); if (up > 0.004f) b.get(2, b1, b2);
            l[i] = x * dry + lp[0].run(a1) * dn * 1.2f + b1 * up * 0.8f; r[i] = y * dry + lp[1].run(a2) * dn * 1.2f + b2 * up * 0.8f;
        }
    }
};
// 부는 음을 따라 신시사이저를 울린다
struct Synth : Fx {
    Tracker t; Svf f[2]; Env e{8, 90}; float mix = .5f, br = .5f, gl = .01f, hz = 0, det = .3f, amp = 0; double ph[4] = {0, .3, .6, .1}; int wave = 0, oct = 0; unsigned k = 0; float z = 0;
    Synth() { snap = 3; }
    void set(const float *p) override { wave = pick(p[0], 4); oct = pick(p[1], 3) - 1; mix = p[2]; br = p[3]; det = p[4]; gl = 0.02f / (1 + p[5] * p[5] * 300); }
    static inline float blep(double t, double d) { if (t < d) { t /= d; return (float)(t + t - t * t - 1); } if (t > 1 - d) { t = (t - 1) / d; return (float)(t * t + t + t + 1); } return 0; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float x = (l[i] + r[i]) * 0.5f, v = e.run(x); t.put(x);
            if (t.clear > 0.7f && t.hz > 60) { if (hz <= 0 || amp < 0.003f) hz = t.hz; hz += (t.hz - hz) * gl; }
            float want = t.clear > 0.55f && hz > 0 ? v : 0; amp += (want - amp) * 0.002f;
            if ((k++ & 15) == 0) for (auto &q : f) q.set(std::min(15000.f, hz * 1.2f + 300 + br * br * 9000 * (0.3f + std::min(1.f, amp * 5))), 1.1f);
            float a = 0, b = 0; static const float D[4] = {-1, 1, -.45f, .55f};
            for (int q = 0; q < 4; q++) {
                double d = std::min(0.45, (double)hz * (oct < 0 ? .5 : oct > 0 ? 2 : 1) * (1 + D[q] * det * 0.009) / SR); ph[q] += d; if (ph[q] >= 1) ph[q] -= 1; double p = ph[q]; float o;
                if (wave == 0) o = (float)(2 * p - 1) - blep(p, d); else if (wave == 1) { double h = p + .5; if (h >= 1) h -= 1; o = (p < .5 ? 1.f : -1.f) + blep(p, d) - blep(h, d); o *= .75f; } else if (wave == 2) o = tri((float)p) * 1.5f; else o = sinf(TAU * (float)p + 2.2f * std::min(1.f, amp * 5) * sinf(2 * TAU * (float)p)) * 1.4f;
                if (q & 1) b += o; else a += o;
            }
            f[0].run((a + b * .35f) * amp * 1.3f); f[1].run((b + a * .35f) * amp * 1.3f); l[i] += (f[0].lp * 0.62f - l[i]) * mix; r[i] += (f[1].lp * 0.62f - r[i]) * mix;
        }
    }
};
// 소리의 모양만 남기고 바람 소리로 바꾼다
struct Wind : Fx {
    static constexpr int B = 16; Svf in[B], out[2][B]; float e[B] = {}, mix = .6f, q = 6; Rnd rn;
    void set(const float *p) override { mix = p[0]; q = 2 + p[1] * 16; for (int k = 0; k < B; k++) { float f = 180 * powf(2.f, (float)k * 0.4f) * powf(2.f, p[2] / 12); in[k].set(f / powf(2.f, p[2] / 12), 3.5f); for (auto &o : out) o[k].set(f, q); } }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float x = (l[i] + r[i]) * 0.5f, a = 0, b = 0, n1 = rn.n(), n2 = rn.n();
            for (int k = 0; k < B; k++) { in[k].run(x); float v = fabsf(in[k].bp); e[k] += (v - e[k]) * (v > e[k] ? 0.01f : 0.0008f); out[0][k].run(n1 * e[k]); out[1][k].run(n2 * e[k]); a += out[0][k].bp; b += out[1][k].bp; }
            float g = 0.34f * sqrtf(q); l[i] += (a * g * 0.5f - l[i]) * mix; r[i] += (b * g * 0.5f - r[i]) * mix;
        }
    }
};
// 조금씩 어긋난 여러 사람
struct Crowd : Fx {
    static constexpr int V = 8; Delay d{8192}; struct One { float a = 0, b = 0, ph = 0, rate = .3f, base = 900, pan = 0; Lp1 lp; } v[V]; int cnt = 4; float loose = .5f, wide = .8f, mix = .6f; Rnd q;
    Crowd() { snap = 1; for (int k = 0; k < V; k++) { v[k].rate = 0.17f + 0.083f * (float)k; v[k].ph = q.f(); v[k].base = 700 + 330.f * (float)k; v[k].pan = (k & 1 ? 1.f : -1.f) * (0.35f + 0.65f * (float)(k / 2) / 3); v[k].lp.hz(5200 + 900.f * (float)(k % 4)); } }
    void set(const float *p) override { static const int C[3] = {2, 4, 8}; cnt = C[pick(p[0], 3)]; loose = p[1]; wide = p[2]; mix = p[3]; }
    void run(float *l, float *r, int n) override {
        float g = mix * 1.5f / sqrtf((float)cnt);
        for (int i = 0; i < n; i++) {
            d.put((l[i] + r[i]) * 0.5f); float a = 0, b = 0;
            for (int k = 0; k < cnt; k++) { auto &o = v[k]; o.ph += o.rate / SR; if (o.ph >= 1) o.ph -= 1; float s = sinf(TAU * o.ph) + 0.5f * sinf(TAU * o.ph * 2 + (float)k), t = 240 + o.base * loose + s * (30 + 130 * loose) / (o.rate * 3), x = o.lp.run(d.at(std::max(2.f, t))), p = o.pan * wide; a += x * std::min(1.f, 1 - p); b += x * std::min(1.f, 1 + p); }
            l[i] = l[i] * (1 - mix * 0.45f) + a * g; r[i] = r[i] * (1 - mix * 0.45f) + b * g;
        }
    }
};

std::unique_ptr<Fx> makeFxMore(const std::string &t) {
    typedef std::unique_ptr<Fx> U;
    if (t == "shimmer") return U(new Shimmer);
    if (t == "spring") return U(new Spring);
    if (t == "duckverb") return U(new DuckVerb);
    if (t == "bloom") return U(new Bloom);
    if (t == "revecho") return U(new RevEcho);
    if (t == "duckecho") return U(new DuckEcho);
    if (t == "taps") return U(new TapEcho);
    if (t == "grain") return U(new Grain);
    if (t == "tilt") return U(new Tilt);
    if (t == "exciter") return U(new Exciter);
    if (t == "tame") return U(new Tame);
    if (t == "autofilter") return U(new AutoFilter);
    if (t == "vowel") return U(new Vowel);
    if (t == "pipe") return U(new Pipe);
    if (t == "punch") return U(new Punch);
    if (t == "bands3") return U(new Bands3);
    if (t == "level") return U(new Level);
    if (t == "swell") return U(new Swell);
    if (t == "rotary") return U(new Rotary);
    if (t == "barber") return U(new Barber);
    if (t == "harmtrem") return U(new HarmTrem);
    if (t == "slicer") return U(new Slicer);
    if (t == "orbit") return U(new Orbit);
    if (t == "vinyl") return U(new Vinyl);
    if (t == "fuzz") return U(new Fuzz(false));
    if (t == "octfuzz") return U(new Fuzz(true));
    if (t == "megaphone") return U(new Horn(false));
    if (t == "walkie") return U(new Horn(true));
    if (t == "harmony") return U(new Harmony);
    if (t == "octave") return U(new Octave);
    if (t == "synth") return U(new Synth);
    if (t == "wind") return U(new Wind);
    if (t == "crowd") return U(new Crowd);
    // 무료로 공개된 Airwindows 이펙트. 이름, 여운(초), 크기 맞춤, 화면의 값이 가리키는 원본의 자리
    static const struct { const char *id, *name; double tail; float gain; std::vector<int> map; } A[] = {
        {"cathedral", "kCathedral5", 6, 1.3, {0, 1, 2, 3, 4, 5}},
        {"cosmos", "kCosmos", 13, 1.1, {0, 2, 3, 4, 5}},
        {"woodroom", "kWoodRoom", 2.5, 1.25, {0, 2, 3, 4, 5}},
        {"loudhall", "kGuitarHall2", 5, 1.35, {0, 2, 3, 4, 5}},
        {"station", "kStation", 2.5, 1.35, {0, 2, 3, 4, 5}},
        {"city", "kCyberCity", 10, 1.1, {}},
        {"ship", "kAlienSpaceship", 9, 1.35, {0, 1, 2, 3, 4, 5}},
        {"tinyverb", "VerbTiny", 8, 1, {0, 2, 3, 4}},
        {"bigplate", "kPlate140", 6, 1, {1, 2, 3, 4}},
        {"chamber", "Chamber2", 4, 0.9, {}},
        {"cream", "CreamCoat", 5, 1, {0, 1, 2, 3, 4}},
        {"deep", "Verbity2", 9, 0.55, {}},
        {"endless", "Infinity2", 13, 1, {0, 1, 2, 4, 5}},
        {"fourtap", "PurestEcho", 1.2, 1.45, {}},
        {"pitchecho", "PitchDelay", 8, 1, {0, 1, 2, 3, 4, 5}},
        {"jam", "Echojam", 8, 1.7, {}},
        {"twoecho", "Doublelay", 4, 1.25, {}},
        {"param", "Parametric", .3, 1, {0, 1, 3, 4, 6, 7}},
        {"isolate", "Isolator3", .3, 1, {}},
        {"weight", "Weight", .3, 1, {}},
        {"woodbox", "WoodenBox", .6, 1, {}},
        {"synthfilter", "YLowpass", .3, 0.9, {0, 1, 2, 3, 5}},
        {"cabinet", "Cabs2", .3, 1, {}},
        {"varimu", "VariMu", .3, 0.8, {}},
        {"pop", "Pop2", .3, 0.85, {}},
        {"glue", "Logical4", .3, 1.2, {}},
        {"tide", "SurgeTide", .3, 1, {}},
        {"softgate", "SoftGate", .3, 1, {}},
        {"vibe", "GalacticVibe", .3, 1.2, {}},
        {"melt", "Melt", .8, 1.45, {0, 1, 3}},
        {"deepchorus", "ChorusEnsemble", .4, 1.6, {}},
        {"flutter", "Flutter2", .3, 1, {}},
        {"solid", "Srsly3", .3, 1.15, {0, 1, 3, 5}},
        {"cleanamp", "ChimeyGuitar2", .3, 0.8, {0, 1, 2, 3, 4, 6, 7}},
        {"grind", "GrindAmp", .3, 0.45, {0, 1, 3}},
        {"bassamp", "BassAmp", 1.2, 1.4, {}},
        {"reel", "IronOxide5", .3, 0.5, {0, 1, 2, 3, 4, 6}},
        {"mixer", "Mackity", .3, 0.3, {}},
        {"hottube", "HardVacuum", .3, 1, {0, 1, 2, 4}},
        {"console", "Channel9", .3, 0.85, {}},
        {"sampler", "Pockey2", .3, 1, {}},
        {"glitter", "BitGlitter", .3, 1, {0, 1, 3}},
        {"ringmod", "RingModulator", .3, 1, {}},
        {"glitch", "GlitchShifter", 3, 1.3, {}}};
    for (auto &a : A) if (t == a.id) return U(new Aw(a.name, a.tail, a.gain, a.map));
    return nullptr;
}
}
