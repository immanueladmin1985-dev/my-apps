// 이펙트 모음. 이름과 값의 순서는 화면의 js/fxdefs.js 와 같아야 한다.
#include "fx.h"
#include "conv.h"
#include "../vendor/airwindows/aw.h"

namespace rs {
static inline float tri(float p) { float t = p < 0.5f ? 4 * p - 1 : 3 - 4 * p; return t * (1.5f - 0.5f * t * t); }
static inline float env1(float ms) { return 1.f - expf(-1000.f / (std::max(0.05f, ms) * SR)); }

// 늦춤 줄
struct Delay {
    std::vector<float> b; int w = 0; unsigned m;
    explicit Delay(int pow2) : b((size_t)pow2, 0.f), m((unsigned)pow2 - 1) {}
    inline void put(float x) { b[(unsigned)w++ & m] = x; }
    // 방금 넣은 것이 0
    inline float at(float d) const { int i = (int)d; float f = d - (float)i; return b[(unsigned)(w - 1 - i) & m] * (1 - f) + b[(unsigned)(w - 2 - i) & m] * f; }
};

// ───────── 음색
struct Eq4 : Fx {
    Biquad q[4]; bool on[4] = {false, false, false, false};
    void set(const float *p) override {
        for (int k = 0; k < 4; k++) on[k] = fabsf(p[k]) > 0.05f;
        q[0].shelf(130, p[0], false); q[1].peak(380, 0.9, p[1]); q[2].peak(2600, 0.8, p[2]); q[3].shelf(8000, p[3], true);
    }
    void run(float *l, float *r, int n) override { for (int k = 0; k < 4; k++) if (on[k]) for (int i = 0; i < n; i++) { l[i] = q[k].run(l[i], 0); r[i] = q[k].run(r[i], 1); } }
};
struct Eq8 : Fx {
    Biquad q[8]; bool on[8] = {};
    void set(const float *p) override {
        static const double f[8] = {70, 160, 350, 800, 1800, 4000, 8000, 13500};
        for (int k = 0; k < 8; k++) { on[k] = fabsf(p[k]) > 0.05f; if (k == 0) q[k].shelf(f[k], p[k], false); else if (k == 7) q[k].shelf(f[k], p[k], true); else q[k].peak(f[k], 1.1, p[k]); }
    }
    void run(float *l, float *r, int n) override { for (int k = 0; k < 8; k++) if (on[k]) for (int i = 0; i < n; i++) { l[i] = q[k].run(l[i], 0); r[i] = q[k].run(r[i], 1); } }
};
// 낮은 쪽 자르기, 높은 쪽 자르기
struct Cut : Fx {
    Biquad h[2], lo[2]; bool a = false, b = false;
    void set(const float *p) override {
        a = p[0] > 15; b = p[1] > 100 && p[1] < 19900;
        if (a) { h[0].hp(p[0], 0.541); h[1].hp(p[0], 1.307); }
        if (b) { lo[0].lp(p[1], 0.541); lo[1].lp(p[1], 1.307); }
    }
    void run(float *l, float *r, int n) override {
        if (a) for (int i = 0; i < n; i++) { l[i] = h[1].run(h[0].run(l[i], 0), 0); r[i] = h[1].run(h[0].run(r[i], 1), 1); }
        if (b) for (int i = 0; i < n; i++) { l[i] = lo[1].run(lo[0].run(l[i], 0), 0); r[i] = lo[1].run(lo[0].run(r[i], 1), 1); }
    }
};
// 소리 크기를 따라 열리는 와우
struct Wah : Fx {
    float sens = 1, base = 400, res = 4, mix = 1, e = 0; float s1[2] = {0, 0}, s2[2] = {0, 0};
    void set(const float *p) override { sens = p[0]; base = p[1]; res = p[2]; mix = p[3]; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float a = std::max(fabsf(l[i]), fabsf(r[i])); e += (a - e) * (a > e ? 0.004f : 0.0003f);
            float f = std::min(5000.f, base * (1 + std::min(1.f, e * 4 * sens) * 7)), g = tanf((float)M_PI * f / SR), k = 1 / res, a1 = 1 / (1 + g * (g + k));
            float *x[2] = {l, r};
            for (int c = 0; c < 2; c++) {
                float v0 = x[c][i], v3 = v0 - s2[c], v1 = a1 * s1[c] + a1 * g * v3, v2 = s2[c] + g * v1;
                s1[c] = 2 * v1 - s1[c]; s2[c] = 2 * v2 - s2[c];
                x[c][i] = v0 + (v1 * k * 2.2f + v2 * 0.3f - v0) * mix;
            }
        }
    }
};

// ───────── 음량
struct Gate : Fx {
    float th = 0, floor_ = 0.06f, env = 0, g = 1; int hold = 0;
    void set(const float *p) override { th = db2g(p[0]); floor_ = 0.06f; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float a = std::max(fabsf(l[i]), fabsf(r[i]));
            env = a > env ? a : env * 0.99975f;
            if (env > th) hold = 7200; else if (hold > 0) hold--;
            float want = env > th * 0.6f || hold > 0 ? 1.f : floor_;
            g += (want - g) * (want > g ? 0.02f : 0.0006f);
            l[i] *= g; r[i] *= g;
        }
    }
};
struct DeEss : Fx {
    Biquad ds; float maxCut = 1, th = 0.05f, env = 0, gain = 1, w = 0;
    void set(const float *p) override { ds.hp(5200); w = p[0]; maxCut = 1.f - p[0] * 0.82f; th = 0.05f - p[0] * 0.035f; }
    void run(float *l, float *r, int n) override {
        if (w < 0.004f) return;
        for (int i = 0; i < n; i++) {
            float hl = ds.run(l[i], 0), hr = ds.run(r[i], 1), a = std::max(fabsf(hl), fabsf(hr));
            env += (a - env) * (a > env ? 0.05f : 0.0008f);
            float g = env > th ? std::max(maxCut, th / env) : 1.f;
            gain += (g - gain) * 0.02f;
            l[i] -= hl * (1 - gain); r[i] -= hr * (1 - gain);
        }
    }
};
struct Comp : Fx {
    float th = -12, slope = 0.3f, make = 1, env = 0, gain = 1, target = 1, att = 0.004f, rel = 0.00018f, knee = 6; unsigned k = 0; bool on = true;
    // 손잡이 하나로 쓰는 것
    void set(const float *p) override {
        float c = p[0]; on = c > 0.004f;
        th = -12 - 20 * c; slope = 1 - 1 / (1.6f + 3.4f * c);
        // 줄어든 만큼의 절반 남짓을 다시 올려, 켰을 때 갑자기 작아지거나 커지지 않게 한다
        make = db2g(-(th + 9) * slope * 0.8f);
    }
    void run(float *l, float *r, int n) override {
        if (!on) return;
        for (int i = 0; i < n; i++) {
            float a = std::max(fabsf(l[i]), fabsf(r[i]));
            env += (a - env) * (a > env ? att : rel);
            if ((k++ & 7) == 0) {
                float over = 20.f * log10f(std::max(env, 1e-6f)) - th;
                float red = over <= -knee ? 0 : over >= knee ? over : (over + knee) * (over + knee) / (4 * knee);
                target = db2g(-red * slope);
            }
            gain += (target - gain) * 0.06f;
            l[i] *= gain * make; r[i] *= gain * make;
        }
    }
};
struct Comp2 : Comp {
    void set(const float *p) override { on = true; th = p[0]; slope = 1 - 1 / std::max(1.f, p[1]); att = env1(p[2]); rel = env1(p[3]); make = db2g(p[4]); }
};
struct Limit : Fx {
    float in = 1, ceil_ = 0.9f, g = 1, rel = 0.0003f;
    void set(const float *p) override { in = db2g(p[0]); ceil_ = db2g(p[1]); rel = env1(p[2]); }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float x = l[i] * in, y = r[i] * in, a = std::max(fabsf(x), fabsf(y)), need = a > ceil_ ? ceil_ / a : 1.f;
            if (need < g) g += (need - g) * 0.35f; else g += (need - g) * rel;
            l[i] = ceil_ * tanhf(x * g / ceil_ * 0.98f) * 1.02f; r[i] = ceil_ * tanhf(y * g / ceil_ * 0.98f) * 1.02f;
            if (a * g < ceil_ * 0.6f) { l[i] = x * g; r[i] = y * g; }
            else { float t = std::min(1.f, (a * g / ceil_ - 0.6f) * 5); l[i] = x * g + (l[i] - x * g) * t; r[i] = y * g + (r[i] - y * g) * t; }
        }
    }
};

// ───────── 거칠기
struct Drive : Fx {
    float k = 1, m = 1, w = 0;
    void set(const float *p) override { k = 1 + p[0] * 7; m = 1.f / powf(k, 0.55f); w = std::min(1.f, p[0] * 1.6f); }
    void run(float *l, float *r, int n) override { if (w < 0.006f) return; for (int i = 0; i < n; i++) { l[i] += (tanhf(l[i] * k) * m - l[i]) * w; r[i] += (tanhf(r[i] * k) * m - r[i]) * w; } }
};
struct Crush : Fx {
    float q = 256, step = 1, mix = 1, ph = 1, hl = 0, hr = 0;
    void set(const float *p) override { q = powf(2.f, p[0] - 1); step = std::min(1.f, p[1] / SR); mix = p[2]; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            ph += step;
            if (ph >= 1) { ph -= 1; hl = roundf(l[i] * q) / q; hr = roundf(r[i] * q) / q; }
            l[i] += (hl - l[i]) * mix; r[i] += (hr - r[i]) * mix;
        }
    }
};
// 전화기, 라디오: 좁은 소리와 거친 느낌
struct Phone : Fx {
    Biquad h[2], lo[2], mid; float d = 0, mix = 1;
    void set(const float *p) override { h[0].hp(p[0], 0.541); h[1].hp(p[0], 1.307); lo[0].lp(p[1], 0.541); lo[1].lp(p[1], 1.307); mid.peak(sqrt((double)p[0] * p[1]), 0.8, 6); d = p[2]; mix = p[3]; }
    void run(float *l, float *r, int n) override {
        float k = 1 + d * 12, g = 1 / powf(k, 0.6f);
        for (int i = 0; i < n; i++) {
            float x = (l[i] + r[i]) * 0.5f;
            x = h[1].run(h[0].run(x, 0), 0); x = tanhf(mid.run(x, 0) * k) * g; x = lo[1].run(lo[0].run(x, 0), 0);
            l[i] += (x - l[i]) * mix; r[i] += (x - r[i]) * mix;
        }
    }
};

// ───────── 움직임
struct Chorus : Fx {
    Delay d[2] = {Delay(4096), Delay(4096)}; float w = 0, ph1 = 0, ph2 = 0.37f, rate = 1;
    void set(const float *p) override { w = p[0] * 0.6f; rate = p[1]; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            d[0].put(l[i]); d[1].put(r[i]);
            float a = 720 + 170 * tri(ph1), b = 910 + 190 * tri(ph2);
            ph1 += 0.62f * rate / SR; if (ph1 >= 1) ph1 -= 1;
            ph2 += 0.47f * rate / SR; if (ph2 >= 1) ph2 -= 1;
            float wl = d[0].at(a), wr = d[1].at(b);
            l[i] = l[i] * (1 - w * 0.35f) + wl * w; r[i] = r[i] * (1 - w * 0.35f) + wr * w;
        }
    }
};
struct Flanger : Fx {
    Delay d[2] = {Delay(2048), Delay(2048)}; float rate = 0.2f, dep = 0.7f, fb = 0.5f, mix = 0.5f, ph = 0, y[2] = {0, 0};
    void set(const float *p) override { rate = p[0]; dep = p[1]; fb = std::min(0.92f, p[2]); mix = p[3]; }
    double tail() const override { return 0.5; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            d[0].put(l[i] + y[0] * fb); d[1].put(r[i] + y[1] * fb);
            float p2 = ph + 0.25f; if (p2 >= 1) p2 -= 1;
            y[0] = d[0].at(20 + 300 * dep * (0.5f + 0.5f * tri(ph))); y[1] = d[1].at(20 + 300 * dep * (0.5f + 0.5f * tri(p2)));
            ph += rate / SR; if (ph >= 1) ph -= 1;
            l[i] = l[i] * (1 - mix * 0.4f) + y[0] * mix; r[i] = r[i] * (1 - mix * 0.4f) + y[1] * mix;
        }
    }
};
struct Phaser : Fx {
    float rate = 0.4f, dep = 0.8f, fb = 0.4f, mix = 0.5f, ph = 0, s[2][6] = {}, y[2] = {0, 0}, c[2] = {0, 0}; unsigned k = 0;
    void set(const float *p) override { rate = p[0]; dep = p[1]; fb = std::min(0.9f, p[2]); mix = p[3]; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            if ((k++ & 15) == 0) for (int q = 0; q < 2; q++) {
                float t = ph + q * 0.2f; if (t >= 1) t -= 1;
                float f = 250 * powf(2.f, (0.5f + 0.5f * tri(t)) * 4 * dep), g = tanf((float)M_PI * f / SR); c[q] = (g - 1) / (g + 1);
            }
            ph += rate / SR; if (ph >= 1) ph -= 1;
            float *x[2] = {l, r};
            for (int q = 0; q < 2; q++) {
                float v = x[q][i] + y[q] * fb;
                for (float &z : s[q]) { float o = c[q] * v + z; z = v - c[q] * o; v = o; }
                y[q] = v; x[q][i] = x[q][i] * (1 - mix * 0.5f) + v * mix;
            }
        }
    }
};
struct Trem : Fx {
    float per = 300, dep = 0.6f, shape = 0, ph = 0; bool pan = false;
    explicit Trem(bool p) : pan(p) {}
    void set(const float *p) override { per = std::max(30.f, p[0]); dep = p[1]; shape = p[2]; }
    void run(float *l, float *r, int n) override {
        float st = 1000.f / per / SR;
        for (int i = 0; i < n; i++) {
            float s = sinf(2 * (float)M_PI * ph); if (shape > 0.02f) { float k = 1 + shape * 8; s = tanhf(s * k) / tanhf(k); }
            ph += st; if (ph >= 1) ph -= 1;
            if (pan) { float a = s * dep; l[i] *= std::min(1.f, 1 - a); r[i] *= std::min(1.f, 1 + a); }
            else { float g = 1 - dep * (0.5f + 0.5f * s); l[i] *= g; r[i] *= g; }
        }
    }
};
struct Vibrato : Fx {
    Delay d[2] = {Delay(2048), Delay(2048)}; float rate = 5, dep = 0.3f, ph = 0;
    void set(const float *p) override { rate = p[0]; dep = p[1]; }
    void run(float *l, float *r, int n) override {
        float am = dep * 260 / std::max(1.f, rate);
        for (int i = 0; i < n; i++) {
            d[0].put(l[i]); d[1].put(r[i]); float t = 270 + am * sinf(2 * (float)M_PI * ph);
            ph += rate / SR; if (ph >= 1) ph -= 1;
            l[i] = d[0].at(t); r[i] = d[1].at(t);
        }
    }
};

// ───────── 에코
struct Echo : Fx {
    static constexpr int DL = 131072;
    Delay d[2] = {Delay(DL), Delay(DL)}; float w = 0, ms = 350, now = -1, fb = 0, lp[2] = {0, 0}, dark = 0.42f; int mode = 0;
    Echo() { snap = 1u << 4; }
    void set(const float *p) override { w = p[0]; ms = std::min(2600.f, p[1]); fb = std::min(0.92f, p[2]); dark = p[3]; mode = (int)p[4]; if (now < 0) now = ms; }
    double tail() const override { return ms / 1000.0 * (fb > 0.02f ? std::min(24.0, 6.9 / -log(fb)) : 1.2) + 0.1; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            now += (ms - now) * 0.0004f;
            // 다음에 넣을 자리를 기준으로 읽는다
            float t = now * SR / 1000.f - 1, a = d[0].at(t), b = d[1].at(t);
            lp[0] += (a - lp[0]) * dark; lp[1] += (b - lp[1]) * dark;
            if (mode == 0) {
                // 좌우로 번갈아 울리게 되먹임을 엇갈린다
                d[0].put(l[i] * 0.75f + r[i] * 0.25f + lp[1] * fb); d[1].put((l[i] * 0.25f + r[i] * 0.75f) * 0.75f + lp[0] * fb);
            } else { d[0].put(l[i] + lp[0] * fb); d[1].put(r[i] + lp[1] * fb); }
            l[i] += lp[0] * w; r[i] += lp[1] * w;
        }
    }
};

// ───────── 울림
class Fdn {
public:
    Fdn() {
        static const int base[8] = {1433, 1601, 1867, 2053, 2251, 2399, 2617, 2797};
        for (int i = 0; i < 8; i++) { len[i] = base[i]; line[i].assign(8192, 0.f); lp[i] = 0; }
        static const int ap[2][3] = {{229, 347, 503}, {241, 359, 521}};
        for (int c = 0; c < 2; c++) for (int k = 0; k < 3; k++) diff[c][k].assign((size_t)ap[c][k], 0.f);
        pre[0].assign(4096, 0.f); pre[1].assign(4096, 0.f);
        hp.hp(180);
        set(0.5f, 6800, 1);
    }
    // kind 0 방, 1 홀, 2 성당, 3 판
    void set(float size, float hz, int kind) {
        static const int base[8] = {1433, 1601, 1867, 2053, 2251, 2399, 2617, 2797};
        static const float sc[4] = {0.42f, 1.f, 1.37f, 0.33f};
        kind = std::max(0, std::min(3, kind));
        rt = kind == 0 ? 0.2f + size * size * 1.3f : kind == 1 ? 0.5f + size * size * 4.5f : kind == 2 ? 1.3f + size * size * 7.f : 0.5f + size * size * 3.5f;
        for (int i = 0; i < 8; i++) { len[i] = kind == 1 ? base[i] : (int)((float)base[i] * sc[kind]) | 1; g[i] = powf(10.f, -3.f * (float)len[i] / (rt * SR)); }
        damp = expf(-2 * (float)M_PI * std::max(200.f, hz) / SR);
        preLen = kind == 0 ? 60 + (int)(size * 380) : kind == 1 ? 240 + (int)(size * 1400) : kind == 2 ? 900 + (int)(size * 1900) : 20;
    }
    float rt = 1;
    inline void run(float inL, float inR, float &oL, float &oR) {
        float x[2] = {hp.run(inL, 0), hp.run(inR, 1)};
        for (int c = 0; c < 2; c++) {
            pre[c][(size_t)(pi & 4095)] = x[c];
            x[c] = pre[c][(size_t)((pi - preLen) & 4095)];
            for (int k = 0; k < 3; k++) {
                auto &b = diff[c][k]; int &i = di[c][k];
                float d = b[(size_t)i], v = x[c] - 0.62f * d;
                b[(size_t)i] = v; x[c] = d + 0.62f * v;
                if (++i >= (int)b.size()) i = 0;
            }
        }
        pi++;
        float s[8], sum = 0;
        for (int i = 0; i < 8; i++) {
            float d = line[i][(size_t)((wi - len[i]) & 8191)];
            lp[i] += (d - lp[i]) * (1.f - damp);
            s[i] = lp[i] * g[i];
            sum += s[i];
        }
        sum *= 0.25f;
        for (int i = 0; i < 8; i++) line[i][(size_t)(wi & 8191)] = (i & 1 ? x[1] : x[0]) * 0.35f + s[i] - sum + 1e-20f;
        wi++;
        oL = (s[0] - s[2] + s[4] - s[6]) * 0.9f;
        oR = (s[1] - s[3] + s[5] - s[7]) * 0.9f;
    }
private:
    std::vector<float> line[8], diff[2][3], pre[2];
    int len[8], di[2][3] = {{0, 0, 0}, {0, 0, 0}}, preLen = 900;
    float lp[8], g[8], damp = 0.4f;
    unsigned wi = 0, pi = 0;
    Biquad hp;
};

struct Verb : Fx {
    Fdn v; float mix = 0, width = 1; float lo[2] = {0, 0};
    Verb() { snap = 1u << 4; }
    // 양, 너비, 크기, 울림 어둡게(Hz), 종류
    void set(const float *p) override { mix = p[0]; width = p[1]; v.set(p[2], p[3], (int)(p[4] + 0.5f)); }
    double tail() const override { return 0.3 + v.rt; }
    void run(float *l, float *r, int n) override {
        float w = mix * 1.5f, dry = 1.f - mix * 0.35f;
        for (int i = 0; i < n; i++) {
            float a, b; v.run(l[i], r[i], a, b);
            float m = (a + b) * 0.5f, s = (a - b) * 0.5f * width;
            l[i] = l[i] * dry + (m + s) * w; r[i] = r[i] * dry + (m - s) * w;
        }
    }
};
// 실제 공간에서 잰 울림
struct Space : Fx {
    Conv c; Biquad lo, hi; Delay d[2] = {Delay(8192), Delay(8192)}; float mix = 0.3f, width = 1, pre = 0; bool cut = false;
    explicit Space(std::shared_ptr<const Impulse> i) : c(std::move(i)) { hi.hp(120); }
    void set(const float *p) override { mix = p[0]; width = p[1]; cut = p[2] < 15900; if (cut) lo.lp(p[2]); pre = std::min(160.f, p[3]) * SR / 1000.f; }
    double tail() const override { return c.seconds() + pre / SR; }
    void run(float *l, float *r, int n) override {
        float a[BLOCK], b[BLOCK], dry = 1.f - mix * 0.45f, w = mix * 1.15f;
        for (int i = 0; i < n; i++) { d[0].put(hi.run(l[i], 0)); d[1].put(hi.run(r[i], 1)); a[i] = d[0].at(pre); b[i] = d[1].at(pre); }
        c.run(a, b, n);
        for (int i = 0; i < n; i++) {
            float x = a[i], y = b[i];
            if (cut) { x = lo.run(x, 0); y = lo.run(y, 1); }
            float m = (x + y) * 0.5f, s = (x - y) * 0.5f * width;
            l[i] = l[i] * dry + (m + s) * w; r[i] = r[i] * dry + (m - s) * w;
        }
    }
};

// ───────── 목소리 바꾸기
// 읽는 자리를 옮겨 높이를 바꾼다. 넘어갈 때는 물결이 가장 잘 맞는 자리로 건너뛴다
struct Shifter {
    static constexpr int N = 8192, XF = 320; Delay d[2] = {Delay(N), Delay(N)}, m{N}; float dl = 900, old = 0; int x = 0;
    inline void put(float l, float r) { d[0].put(l); d[1].put(r); m.put(l + r); }
    inline void get(float ratio, float &l, float &r) {
        if (x > 0) {
            float t = (float)x / XF; t = t * t * (3 - 2 * t);
            l = d[0].at(dl) * (1 - t) + d[0].at(old) * t; r = d[1].at(dl) * (1 - t) + d[1].at(old) * t;
            x--; old += 1 - ratio; if (old < 0) old = 0;
        } else { l = d[0].at(dl); r = d[1].at(dl); }
        dl += 1 - ratio;
        if (x == 0) {
            float need = fabsf(1 - ratio) * XF + 8;
            if (ratio > 1 && dl < need) jump(+1); else if (ratio < 1 && dl > 2300) jump(-1);
        }
    }
    void jump(int dir) {
        float best = -1e9f; int bl = 700;
        for (int L = 260; L <= 1500; L += 4) {
            float s = 0, e = 1e-6f;
            for (int k = 0; k < 320; k += 5) { float a = m.at(dl + (float)k), b = m.at(dl + (float)(dir * L + k)); s += a * b; e += b * b; }
            s = s / sqrtf(e) - (float)L * 1e-6f; if (s > best) { best = s; bl = L; }
        }
        old = dl; dl += (float)(dir * bl); if (dl < 2) dl = 2; x = XF;
    }
};
struct Pitch : Fx {
    Shifter a, b; float ra = 1, rb = 1, va = 1, vb = 0, dry = 0;
    // 첫째 높이, 둘째 높이(반음), 둘째 크기, 원래 소리 크기, 첫째 크기
    void set(const float *p) override { ra = powf(2.f, p[0] / 12); rb = powf(2.f, p[1] / 12); vb = p[2]; dry = p[3]; va = p[4]; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float xl = l[i], xr = r[i], al, ar, bl = 0, br = 0; a.put(xl, xr); a.get(ra, al, ar);
            if (vb > 0.004f) { b.put(xl, xr); b.get(rb, bl, br); }
            // 두 소리를 조금 벌려 놓는다
            l[i] = xl * dry + al * va + bl * vb * 0.75f; r[i] = xr * dry + ar * va * (vb > 0.004f ? 0.8f : 1.f) + br * vb;
        }
    }
};
struct Robot : Fx {
    float hz = 90, mix = 1, metal = 0.5f, ph = 0; Delay d{4096}; float y = 0; int len = 500;
    void set(const float *p) override { hz = p[0]; metal = p[1]; mix = p[2]; len = (int)(SR / std::max(30.f, hz)); }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float x = (l[i] + r[i]) * 0.5f, s = sinf(2 * (float)M_PI * ph); ph += hz * 0.5f / SR; if (ph >= 1) ph -= 1;
            float v = x * (0.35f + 0.65f * s) * 1.5f; y = d.at((float)len); float o = v + y * metal * 0.82f; d.put(o); o *= 1 - metal * 0.45f;
            l[i] += (o - l[i]) * mix; r[i] += (o - r[i]) * mix;
        }
    }
    double tail() const override { return 0.6; }
};
// 한 번 더 부른 듯이
struct Doubler : Fx {
    Delay d[2] = {Delay(8192), Delay(8192)}; float w = 0.5f, t = 20, det = 0.5f, p1 = 0, p2 = 0.3f;
    void set(const float *p) override { w = p[0]; t = p[1]; det = p[2]; }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            d[0].put(l[i]); d[1].put(r[i]);
            float a = d[0].at(t * 48 + 90 * det * (1 + tri(p1))), b = d[1].at(t * 48 * 1.37f + 110 * det * (1 + tri(p2)));
            p1 += 0.31f / SR; if (p1 >= 1) p1 -= 1;
            p2 += 0.23f / SR; if (p2 >= 1) p2 -= 1;
            l[i] = l[i] * (1 - w * 0.2f) + (a * 0.85f + b * 0.1f) * w * 0.8f; r[i] = r[i] * (1 - w * 0.2f) + (b * 0.85f + a * 0.1f) * w * 0.8f;
        }
    }
};
struct Wide : Fx {
    Delay d{4096}; Biquad low; float w = 1, f = 0;
    void set(const float *p) override { w = p[0]; f = p[1]; low.hp(180); }
    void run(float *l, float *r, int n) override {
        for (int i = 0; i < n; i++) {
            float m = (l[i] + r[i]) * 0.5f, s = (l[i] - r[i]) * 0.5f; d.put(low.run(m, 0));
            // 가운데만 있는 목소리도 퍼지게, 살짝 늦은 소리를 좌우에 반대로 더한다
            s = s * w + (d.at(530) * 0.6f + d.at(1210) * 0.4f) * f * 0.7f;
            l[i] = m + s; r[i] = m - s;
        }
    }
};

// ───────── Airwindows
struct Aw : Fx {
    std::unique_ptr<AudioEffectX> e; std::string n; int k; double t = 0.4; float out = 1; double dx[2] = {0, 0}, dy[2] = {0, 0};
    Aw(const std::string &name, double tl, float g) : e(makeAirwindows(name)), n(name), k(e ? e->count : 0), t(tl), out(g) {}
    void set(const float *p) override { for (int i = 0; i < std::min(k, NP); i++) e->setParameter(i, std::max(0.f, std::min(1.f, p[i]))); }
    void run(float *l, float *r, int c) override {
        float a[BLOCK], b[BLOCK], *in[2] = {l, r}, *o[2] = {a, b};
        e->processReplacing(in, o, c);
        for (int i = 0; i < c; i++) { l[i] = std::isfinite(a[i]) ? a[i] * out : 0; r[i] = std::isfinite(b[i]) ? b[i] * out : 0; }
        // 소리가 끝난 뒤에도 한쪽으로 치우친 값이 남는 것이 있어, 8Hz 아래는 거른다
        for (int i = 0; i < c; i++) {
            double x = l[i]; dy[0] = x - dx[0] + 0.99895 * dy[0]; dx[0] = x; l[i] = (float)dy[0];
            x = r[i]; dy[1] = x - dx[1] + 0.99895 * dy[1]; dx[1] = x; r[i] = (float)dy[1];
        }
    }
    double tail() const override { return t; }
};

std::unique_ptr<Fx> makeFx(const std::string &t, const std::string &path) {
    typedef std::unique_ptr<Fx> U;
    if (t == "eq") return U(new Eq4);
    if (t == "eq8") return U(new Eq8);
    if (t == "cut") return U(new Cut);
    if (t == "wah") return U(new Wah);
    if (t == "gate") return U(new Gate);
    if (t == "deess") return U(new DeEss);
    if (t == "comp") return U(new Comp);
    if (t == "comp2") return U(new Comp2);
    if (t == "limit") return U(new Limit);
    if (t == "drive") return U(new Drive);
    if (t == "crush") return U(new Crush);
    if (t == "phone") return U(new Phone);
    if (t == "chorus") return U(new Chorus);
    if (t == "flanger") return U(new Flanger);
    if (t == "phaser") return U(new Phaser);
    if (t == "trem") return U(new Trem(false));
    if (t == "autopan") return U(new Trem(true));
    if (t == "vibrato") return U(new Vibrato);
    if (t == "echo") return U(new Echo);
    if (t == "verb") return U(new Verb);
    if (t == "space") { auto i = Impulse::load(path); return i ? U(new Space(i)) : nullptr; }
    if (t == "pitch") return U(new Pitch);
    if (t == "robot") return U(new Robot);
    if (t == "double") return U(new Doubler);
    if (t == "wide") return U(new Wide);
    static const struct { const char *id, *name; double tail; float gain; } A[] = {
        {"air", "Air4", .3, 1}, {"soft", "ButterComp2", .3, 1}, {"press", "Pressure5", .3, .66}, {"tube", "Tube2", .3, 1}, {"tape", "ToTape8", .3, 1}, {"amp", "FireAmp", .3, .45}, {"dense", "Density2", .3, .68},
        {"ensemble", "StereoEnsemble", .4, .64}, {"tapeecho", "TapeDelay2", 6, 1}, {"plate", "kPlateA", 5, .75}, {"galaxy", "Galactic3", 12, 1}, {"far", "Distance2", 1.0, 1}, {"podcast", "Podcast", .3, .5}};
    for (auto &a : A) if (t == a.id) return U(new Aw(a.name, a.tail, a.gain));
    return nullptr;
}
}
