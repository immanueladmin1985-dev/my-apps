// 여러 이펙트가 함께 쓰는 부품
#pragma once
#include "fx.h"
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

// 여러 줄이 서로 되먹이는 울림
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
// Airwindows 를 감싼 것. map 은 화면의 값 순서가 원본과 다를 때 쓴다
struct Aw : Fx {
    std::unique_ptr<AudioEffectX> e; std::string n; int k; double t = 0.4; float out = 1; double dx[2] = {0, 0}, dy[2] = {0, 0};
    std::vector<int> map;
    Aw(const std::string &name, double tl, float g, std::vector<int> m = {}) : e(makeAirwindows(name)), n(name), k(e ? e->count : 0), t(tl), out(g), map(std::move(m)) { if (map.empty()) for (int i = 0; i < std::min(k, NP); i++) map.push_back(i); }
    void set(const float *p) override { for (size_t i = 0; i < map.size(); i++) if (map[i] >= 0) e->setParameter(map[i], std::max(0.f, std::min(1.f, p[i]))); }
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

// 두 번째 묶음 (fxmore.cpp). 모르는 이름이면 nullptr
std::unique_ptr<Fx> makeFxMore(const std::string &type);
}
