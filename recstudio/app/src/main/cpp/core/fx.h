// 트랙 이펙트와 마스터 처리. 모두 실시간으로 돌며, 값이 바뀌면 딱딱 소리가 나지 않게 천천히 따라간다.
#pragma once
#include <array>
#include <cmath>
#include <cstring>
#include <vector>
#include <algorithm>
#include "wav.h"

namespace rs {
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
    void clear() { z1[0] = z1[1] = z2[0] = z2[1] = 0; }
};

// 이펙트 값 순서. 화면(JS)의 FXP 목록과 같아야 한다.
enum P { HPF, GATE, EQ_LOW, EQ_LMID, EQ_MID, EQ_HIGH, COMP, DEESS, DRIVE, CHORUS, ECHO, ECHO_MS, ECHO_FB, VERB, VERB_SIZE, VERB_TONE, P_COUNT };
using Params = std::array<float, P_COUNT>;
inline Params defaultParams() {
    Params p{}; p[GATE] = -100; p[ECHO_MS] = 350; p[ECHO_FB] = 0.35f; p[VERB_SIZE] = 0.5f; p[VERB_TONE] = 0.5f; return p;
}

class Reverb {
public:
    Reverb() {
        static const int base[8] = {1433, 1601, 1867, 2053, 2251, 2399, 2617, 2797};
        for (int i = 0; i < 8; i++) { len[i] = base[i]; line[i].assign(8192, 0.f); lp[i] = 0; }
        static const int ap[2][3] = {{229, 347, 503}, {241, 359, 521}};
        for (int c = 0; c < 2; c++) for (int k = 0; k < 3; k++) diff[c][k].assign((size_t)ap[c][k], 0.f);
        pre[0].assign(4096, 0.f); pre[1].assign(4096, 0.f);
        hp.hp(180);
        set(0.5f, 0.5f);
    }
    void set(float size, float tone) {
        if (size == lastSize && tone == lastTone) return;
        lastSize = size; lastTone = tone;
        float rt = 0.5f + size * size * 4.5f;
        for (int i = 0; i < 8; i++) g[i] = powf(10.f, -3.f * (float)len[i] / (rt * SR));
        damp = 0.75f - tone * 0.68f;
        preLen = 240 + (int)(size * 1400);
    }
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
    void clear() {
        for (auto &l : line) std::fill(l.begin(), l.end(), 0.f);
        for (auto &a : diff) for (auto &b : a) std::fill(b.begin(), b.end(), 0.f);
        for (auto &p : pre) std::fill(p.begin(), p.end(), 0.f);
        for (float &v : lp) v = 0;
        hp.clear();
    }
private:
    std::vector<float> line[8], diff[2][3], pre[2];
    int len[8], di[2][3] = {{0, 0, 0}, {0, 0, 0}}, preLen = 900;
    float lp[8], g[8], damp = 0.4f, lastSize = -1, lastTone = -1;
    unsigned wi = 0, pi = 0;
    Biquad hp;
};

class TrackFx {
public:
    TrackFx() : cur(defaultParams()) { for (auto &d : dl) d.assign(DL, 0.f); for (auto &c : ch) c.assign(4096, 0.f); update(cur, true); }

    // l, r 을 제자리에서 처리. n <= BLOCK
    void process(float *l, float *r, int n, const Params &target) {
        bool changed = false;
        for (int i = 0; i < P_COUNT; i++) {
            float d = target[(size_t)i] - cur[(size_t)i];
            if (d == 0) continue;
            changed = true;
            float eps = i == HPF || i == ECHO_MS ? 0.5f : 0.002f;
            if (fabsf(d) < eps) cur[(size_t)i] = target[(size_t)i];
            else cur[(size_t)i] += d * 0.12f;
        }
        if (changed) update(cur, false);
        const Params &p = cur;
        if (p[HPF] > 15) for (int i = 0; i < n; i++) { l[i] = hpf[1].run(hpf[0].run(l[i], 0), 0); r[i] = hpf[1].run(hpf[0].run(r[i], 1), 1); }
        if (p[GATE] > -90) {
            float th = db2g(p[GATE]);
            for (int i = 0; i < n; i++) {
                float a = std::max(fabsf(l[i]), fabsf(r[i]));
                gEnv = a > gEnv ? a : gEnv * 0.99975f;
                if (gEnv > th) gHold = 7200; else if (gHold > 0) gHold--;
                float want = gEnv > th * 0.6f || gHold > 0 ? 1.f : 0.06f;
                gGain += (want - gGain) * (want > gGain ? 0.02f : 0.0006f);
                l[i] *= gGain; r[i] *= gGain;
            }
        }
        for (int k = 0; k < 4; k++) if (eqOn[k]) for (int i = 0; i < n; i++) { l[i] = eq[k].run(l[i], 0); r[i] = eq[k].run(r[i], 1); }
        if (p[DEESS] > 0.004f) {
            float maxCut = 1.f - p[DEESS] * 0.82f, th = 0.05f - p[DEESS] * 0.035f;
            for (int i = 0; i < n; i++) {
                float hl = ds.run(l[i], 0), hr = ds.run(r[i], 1);
                float a = std::max(fabsf(hl), fabsf(hr));
                dEnv += (a - dEnv) * (a > dEnv ? 0.05f : 0.0008f);
                float g = dEnv > th ? std::max(maxCut, th / dEnv) : 1.f;
                dGain += (g - dGain) * 0.02f;
                l[i] -= hl * (1 - dGain); r[i] -= hr * (1 - dGain);
            }
        }
        if (p[COMP] > 0.004f) {
            for (int i = 0; i < n; i++) {
                float a = std::max(fabsf(l[i]), fabsf(r[i]));
                cEnv += (a - cEnv) * (a > cEnv ? cAtt : cRel);
                if ((ci++ & 7) == 0) {
                    float over = 20.f * log10f(std::max(cEnv, 1e-6f)) - cTh;
                    float knee = 6.f, red = over <= -knee ? 0 : over >= knee ? over : (over + knee) * (over + knee) / (4 * knee);
                    cTarget = db2g(-red * cSlope);
                    reduction = cTarget;
                }
                cGain += (cTarget - cGain) * 0.06f;
                float g = cGain * cMake;
                l[i] *= g; r[i] *= g;
            }
        } else reduction = 1;
        if (p[DRIVE] > 0.004f) {
            float k = 1 + p[DRIVE] * 7, m = 1.f / powf(k, 0.55f), w = std::min(1.f, p[DRIVE] * 1.6f);
            for (int i = 0; i < n; i++) {
                l[i] += (tanhf(l[i] * k) * m - l[i]) * w;
                r[i] += (tanhf(r[i] * k) * m - r[i]) * w;
            }
        }
        if (p[CHORUS] > 0.004f) {
            float w = p[CHORUS] * 0.6f;
            for (int i = 0; i < n; i++) {
                ch[0][(size_t)(cw & 4095)] = l[i]; ch[1][(size_t)(cw & 4095)] = r[i];
                float a = 720 + 170 * lfo(ph1), b = 910 + 190 * lfo(ph2);
                ph1 += 0.62f / SR; if (ph1 >= 1) ph1 -= 1;
                ph2 += 0.47f / SR; if (ph2 >= 1) ph2 -= 1;
                float wl = tap(ch[0], a), wr = tap(ch[1], b);
                l[i] = l[i] * (1 - w * 0.35f) + wl * w; r[i] = r[i] * (1 - w * 0.35f) + wr * w;
                cw++;
            }
        }
        if (p[ECHO] > 0.004f) {
            for (int i = 0; i < n; i++) {
                eMs += (p[ECHO_MS] - eMs) * 0.0004f;
                float d = std::min((float)DL - 4, eMs * SR / 1000.f);
                float a = tapE(0, d), b = tapE(1, d);
                eLp[0] += (a - eLp[0]) * 0.42f; eLp[1] += (b - eLp[1]) * 0.42f;
                float fb = p[ECHO_FB];
                // 좌우로 번갈아 울리게 되먹임을 엇갈린다
                dl[0][(size_t)(ew % DL)] = (l[i] * 0.75f + r[i] * 0.25f) + eLp[1] * fb;
                dl[1][(size_t)(ew % DL)] = (l[i] * 0.25f + r[i] * 0.75f) * 0.75f + eLp[0] * fb;
                ew++; if (ew >= DL * 1000) ew -= DL * 999;
                l[i] += eLp[0] * p[ECHO]; r[i] += eLp[1] * p[ECHO];
            }
        }
        if (p[VERB] > 0.004f) {
            float w = p[VERB] * 1.5f, dry = 1.f - p[VERB] * 0.35f;
            for (int i = 0; i < n; i++) {
                float a, b;
                verb.run(l[i], r[i], a, b);
                l[i] = l[i] * dry + a * w; r[i] = r[i] * dry + b * w;
            }
        }
    }
    // 이펙트가 하나도 켜져 있지 않으면 계산을 건너뛴다
    static bool active(const Params &p) {
        return p[HPF] > 15 || p[GATE] > -90 || p[EQ_LOW] != 0 || p[EQ_LMID] != 0 || p[EQ_MID] != 0 || p[EQ_HIGH] != 0 || p[COMP] > 0.004f ||
               p[DEESS] > 0.004f || p[DRIVE] > 0.004f || p[CHORUS] > 0.004f || p[ECHO] > 0.004f || p[VERB] > 0.004f;
    }
    // 소리가 끝난 뒤 여운이 남는 길이(프레임)
    static int64_t tail(const Params &p) {
        double t = 0.3;
        if (p[ECHO] > 0.004f) t += p[ECHO_MS] / 1000.0 * (p[ECHO_FB] > 0.02f ? std::min(24.0, 6.9 / -log(std::min(0.92f, p[ECHO_FB]))) : 1);
        if (p[VERB] > 0.004f) t += 0.6 + p[VERB_SIZE] * p[VERB_SIZE] * 4.5;
        return (int64_t)(std::min(12.0, t) * SR);
    }
    void clear() {
        for (auto &q : hpf) q.clear();
        for (auto &q : eq) q.clear();
        ds.clear();
        for (auto &d : dl) std::fill(d.begin(), d.end(), 0.f);
        for (auto &c : ch) std::fill(c.begin(), c.end(), 0.f);
        verb.clear();
        gEnv = 0; gGain = 1; dEnv = 0; dGain = 1; cEnv = 0; cGain = cTarget = 1; eLp[0] = eLp[1] = 0;
    }
    void snap(const Params &p) { cur = p; eMs = p[ECHO_MS]; update(cur, true); }
    float reduction = 1;

private:
    static constexpr int DL = 96000;
    static float lfo(float p) { float t = p < 0.5f ? 4 * p - 1 : 3 - 4 * p; return t * (1.5f - 0.5f * t * t); }
    float tap(const std::vector<float> &b, float d) const {
        int i = (int)d; float f = d - (float)i;
        return b[(size_t)((cw - i) & 4095)] * (1 - f) + b[(size_t)((cw - i - 1) & 4095)] * f;
    }
    float tapE(int c, float d) const {
        int i = (int)d; float f = d - (float)i;
        int64_t a = ew - i, b = a - 1;
        size_t ia = (size_t)(((a % DL) + DL) % DL), ib = (size_t)(((b % DL) + DL) % DL);
        return dl[c][ia] * (1 - f) + dl[c][ib] * f;
    }
    void update(const Params &p, bool) {
        if (p[HPF] > 15) { hpf[0].hp(p[HPF], 0.541); hpf[1].hp(p[HPF], 1.307); }
        eqOn[0] = fabsf(p[EQ_LOW]) > 0.05f; eqOn[1] = fabsf(p[EQ_LMID]) > 0.05f; eqOn[2] = fabsf(p[EQ_MID]) > 0.05f; eqOn[3] = fabsf(p[EQ_HIGH]) > 0.05f;
        eq[0].shelf(130, p[EQ_LOW], false); eq[1].peak(380, 0.9, p[EQ_LMID]); eq[2].peak(2600, 0.8, p[EQ_MID]); eq[3].shelf(8000, p[EQ_HIGH], true);
        ds.hp(5200);
        float c = p[COMP];
        cTh = -12 - 20 * c; cSlope = 1 - 1 / (1.6f + 3.4f * c);
        // 줄어든 만큼의 절반 남짓을 다시 올려, 켰을 때 갑자기 작아지거나 커지지 않게 한다
        cMake = db2g(-(cTh + 9) * cSlope * 0.8f);
        verb.set(p[VERB_SIZE], p[VERB_TONE]);
    }
    Params cur;
    Biquad hpf[2], eq[4], ds;
    bool eqOn[4] = {false, false, false, false};
    float gEnv = 0, gGain = 1, dEnv = 0, dGain = 1, cEnv = 0, cGain = 1, cTarget = 1, cTh = -20, cSlope = 0.5f, cMake = 1;
    const float cAtt = 0.004f, cRel = 0.00018f;
    int gHold = 0;
    unsigned ci = 0;
    std::vector<float> dl[2], ch[2];
    int64_t ew = 0; int cw = 0;
    float eMs = 350, eLp[2] = {0, 0}, ph1 = 0, ph2 = 0.37f;
    Reverb verb;
};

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
