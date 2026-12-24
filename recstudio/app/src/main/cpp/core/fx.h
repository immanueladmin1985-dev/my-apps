// 트랙 이펙트와 마스터 처리. 모두 실시간으로 돌며, 값이 바뀌면 딱딱 소리가 나지 않게 천천히 따라간다.
#pragma once
#include <array>
#include <cmath>
#include <cstring>
#include <vector>
#include <algorithm>
#include <memory>
#include <string>
#include "wav.h"

#if defined(__SSE__)
#include <xmmintrin.h>
#endif

namespace rs {
// 아주 작은 수를 0으로 다뤄, 소리가 잦아들 때 계산이 느려지지 않게 한다
struct NoDenormals {
#if defined(__SSE__)
    unsigned old = _mm_getcsr();
    NoDenormals() { _mm_setcsr(old | 0x8040); }
    ~NoDenormals() { _mm_setcsr(old); }
#elif defined(__aarch64__)
    uint64_t old;
    NoDenormals() { __asm__ volatile("mrs %0, fpcr" : "=r"(old)); uint64_t v = old | (1ull << 24); __asm__ volatile("msr fpcr, %0" : : "r"(v)); }
    ~NoDenormals() { __asm__ volatile("msr fpcr, %0" : : "r"(old)); }
#elif defined(__arm__)
    uint32_t old;
    NoDenormals() { __asm__ volatile("vmrs %0, fpscr" : "=r"(old)); uint32_t v = old | (1u << 24); __asm__ volatile("vmsr fpscr, %0" : : "r"(v)); }
    ~NoDenormals() { __asm__ volatile("vmsr fpscr, %0" : : "r"(old)); }
#endif
};
constexpr int BLOCK = 64;
inline float db2g(float d) { return powf(10.f, d * 0.05f); }

struct Biquad {
    float b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    float z1[2] = {0, 0}, z2[2] = {0, 0};
    inline float run(float x, int c) {
        float y = b0 * x + z1[c];
        z1[c] = b1 * x - a1 * y + z2[c];
        z2[c] = b2 * x - a2 * y;
        return y;
    }
    void set(double B0, double B1, double B2, double A0, double A1, double A2) {
        b0 = (float)(B0 / A0); b1 = (float)(B1 / A0); b2 = (float)(B2 / A0); a1 = (float)(A1 / A0); a2 = (float)(A2 / A0);
    }
    void peak(double f, double q, double g) {
        double A = pow(10, g / 40), w = 2 * M_PI * f / SR, al = sin(w) / (2 * q), c = cos(w);
        set(1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A);
    }
    void shelf(double f, double g, bool high) {
        double A = pow(10, g / 40), w = 2 * M_PI * f / SR, c = cos(w), s = sin(w) / 2 * sqrt(2.0) * 2 * sqrt(A);
        s = 2 * sqrt(A) * (sin(w) / 2 * sqrt(2.0));
        if (!high) set(A * ((A + 1) - (A - 1) * c + s), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - s),
                       (A + 1) + (A - 1) * c + s, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - s);
        else set(A * ((A + 1) + (A - 1) * c + s), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - s),
                 (A + 1) - (A - 1) * c + s, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - s);
    }
    void hp(double f, double q = 0.7071) {
        double w = 2 * M_PI * f / SR, al = sin(w) / (2 * q), c = cos(w);
        set((1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + al, -2 * c, 1 - al);
    }
    void lp(double f, double q = 0.7071) {
        double w = 2 * M_PI * f / SR, al = sin(w) / (2 * q), c = cos(w);
        set((1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al);
    }
    void clear() { z1[0] = z1[1] = z2[0] = z2[1] = 0; }
};

// 이펙트 하나. 값은 여덟 개까지이고 순서는 화면의 js/fxdefs.js 에 적힌 것과 같아야 한다.
constexpr int NP = 8;
struct Fx {
    virtual ~Fx() {}
    virtual void set(const float *p) = 0;
    virtual void run(float *l, float *r, int n) = 0;
    // 소리가 끝난 뒤 여운이 남는 시간(초)
    virtual double tail() const { return 0.3; }
    // 천천히 따라가지 않고 바로 바꿀 값(고르기 단추 같은 것)
    unsigned snap = 0;
};
// 모르는 이름이면 nullptr
std::unique_ptr<Fx> makeFx(const std::string &type, const std::string &path);

// 켜고 끌 때와 값을 바꿀 때 딱 소리가 나지 않게 감싼다
class Node {
public:
    Node(const std::string &t, const std::string &p) : type(t), path(p) { fx = makeFx(t, p); }
    const std::string type, path;
    bool ok() const { return fx != nullptr; }
    void reset() { auto f = makeFx(type, path); if (f) { fx = std::move(f); fx->set(cur); } first = true; wet = -1; }
    // 새로 만든 직후, 소리 장치와 나눠 쓰기 전에만 부른다
    void prime(const float *p) { if (!fx) return; memcpy(cur, p, sizeof cur); fx->set(cur); }
    void process(float *l, float *r, int n, const float *target, bool on) {
        if (!fx) return;
        if (wet < 0) wet = on ? 1.f : 0.f;
        if (!on && wet <= 0) return;
        bool ch = first;
        for (int i = 0; i < NP; i++) {
            float d = target[i] - cur[i];
            if (d == 0) continue;
            ch = true;
            if (first || (fx->snap >> i & 1) || fabsf(d) < 1e-3f * std::max(1.f, fabsf(target[i]))) cur[i] = target[i];
            else cur[i] += d * 0.12f;
        }
        if (ch) fx->set(cur);
        first = false;
        if (on && wet >= 1) { fx->run(l, r, n); return; }
        float a[BLOCK], b[BLOCK];
        memcpy(a, l, sizeof(float) * (size_t)n); memcpy(b, r, sizeof(float) * (size_t)n);
        fx->run(l, r, n);
        for (int i = 0; i < n; i++) {
            wet = std::max(0.f, std::min(1.f, wet + (on ? 0.0015f : -0.0015f)));
            l[i] = a[i] + (l[i] - a[i]) * wet; r[i] = b[i] + (r[i] - b[i]) * wet;
        }
    }
    double tail() const { return fx ? fx->tail() : 0; }
private:
    std::unique_ptr<Fx> fx;
    float cur[NP] = {0, 0, 0, 0, 0, 0, 0, 0}, wet = -1;
    bool first = true;
};
struct FxS { std::shared_ptr<Node> n; float p[NP] = {0, 0, 0, 0, 0, 0, 0, 0}; bool on = true; };

// 이어 붙인 이펙트를 차례로 지난다. mix 는 원래 소리와 섞는 정도
inline void runChain(const std::vector<FxS> &fx, float mix, float &mixNow, float *l, float *r, int n) {
    if (fx.empty()) return;
    float a[BLOCK], b[BLOCK];
    bool blend = mix < 0.999f || mixNow < 0.999f;
    if (blend) { memcpy(a, l, sizeof(float) * (size_t)n); memcpy(b, r, sizeof(float) * (size_t)n); }
    for (auto &f : fx) f.n->process(l, r, n, f.p, f.on);
    if (blend) for (int i = 0; i < n; i++) { mixNow += (mix - mixNow) * 0.004f; l[i] = a[i] + (l[i] - a[i]) * mixNow; r[i] = b[i] + (r[i] - b[i]) * mixNow; }
}
inline int64_t chainTail(const std::vector<FxS> &fx) {
    double t = 0; for (auto &f : fx) if (f.on) t += f.n->tail();
    return (int64_t)(std::min(14.0, t) * SR);
}

// 전체 소리: 톤 → 묶어 주는 컴프레서 → 크기 → 리미터
struct MasterParams { float vol = 1, low = 0, mid = 0, high = 0, comp = 0, loud = 0; };
class Master {
public:
    static constexpr int LOOK = 192;
    Master() { reset(); }
    void reset() {
        for (auto &q : eq) q.clear();
        for (auto &d : buf) d.assign(LOOK, 0.f);
        gainReq.assign(LOOK, 1.f); wi = 0; env = 1; cEnv = 0; cG = 1; hold = 0;
    }
    void process(float *l, float *r, int n, const MasterParams &m) {
        if (m.low != p.low || m.mid != p.mid || m.high != p.high) {
            eq[0].shelf(110, m.low, false); eq[1].peak(1500, 0.6, m.mid); eq[2].shelf(9000, m.high, true);
        }
        p = m;
        if (fabsf(p.low) > 0.05f) for (int i = 0; i < n; i++) { l[i] = eq[0].run(l[i], 0); r[i] = eq[0].run(r[i], 1); }
        if (fabsf(p.mid) > 0.05f) for (int i = 0; i < n; i++) { l[i] = eq[1].run(l[i], 0); r[i] = eq[1].run(r[i], 1); }
        if (fabsf(p.high) > 0.05f) for (int i = 0; i < n; i++) { l[i] = eq[2].run(l[i], 0); r[i] = eq[2].run(r[i], 1); }
        float g = p.vol * db2g(p.loud), ceil = 0.891f;
        for (int i = 0; i < n; i++) {
            if (p.comp > 0.004f) {
                float a = std::max(fabsf(l[i]), fabsf(r[i]));
                cEnv += (a - cEnv) * (a > cEnv ? 0.0012f : 0.00012f);
                if ((k++ & 15) == 0) {
                    float over = 20.f * log10f(std::max(cEnv, 1e-6f)) + 22.f;
                    cT = over > 0 ? db2g(-over * 0.5f * p.comp) : 1.f;
                }
                cG += (cT - cG) * 0.01f;
                float mk = 1 + 0.6f * p.comp;
                l[i] *= cG * mk; r[i] *= cG * mk;
            }
            vol += (g - vol) * 0.002f;
            float x = l[i] * vol, y = r[i] * vol, pk = std::max(fabsf(x), fabsf(y));
            float need = pk > ceil ? ceil / pk : 1.f;
            // 앞을 미리 보고 줄여, 큰 소리가 찢어지지 않게 한다
            float ol = buf[0][(size_t)wi], or_ = buf[1][(size_t)wi];
            buf[0][(size_t)wi] = x; buf[1][(size_t)wi] = y; gainReq[(size_t)wi] = need;
            if (++wi >= LOOK) wi = 0;
            if (need < minReq) { minReq = need; hold = LOOK; }
            else if (--hold <= 0) { minReq = *std::min_element(gainReq.begin(), gainReq.end()); hold = minReq < 1 ? LOOK / 4 : 1; }
            env += (minReq - env) * (minReq < env ? 0.035f : 0.0004f);
            l[i] = std::max(-ceil, std::min(ceil, ol * env)); r[i] = std::max(-ceil, std::min(ceil, or_ * env));
        }
        gr = env;
    }
    void snapVol(const MasterParams &m) { vol = m.vol * db2g(m.loud); }
    float gr = 1;
private:
    MasterParams p;
    Biquad eq[3];
    std::vector<float> buf[2], gainReq;
    int wi = 0, hold = 0;
    unsigned k = 0;
    float env = 1, minReq = 1, cEnv = 0, cG = 1, cT = 1, vol = 1;
};
}
