// 반주에서 전주와 절을 찾는다. 반주 반복기(hymn-loop/js/analyze.js)의 방법을 옮긴 것으로, 같은 반주가 한 절 길이만큼 떨어져 되풀이되는 곳을 찾는다
#include "offline.h"
#include <algorithm>
#include <cmath>
namespace rs {
namespace {
constexpr double HOP = 0.05;
constexpr int RATE = 12000, N = 4096;
struct Fft {
    std::vector<float> c, s; std::vector<int> rev;
    Fft() : c(N / 2), s(N / 2), rev(N) {
        for (int i = 0; i < N / 2; i++) { c[(size_t)i] = (float)cos(2 * M_PI * i / N); s[(size_t)i] = (float)-sin(2 * M_PI * i / N); }
        for (int i = 0; i < N; i++) { int r = 0; for (int b = 0; b < 12; b++) if (i >> b & 1) r |= 1 << (11 - b); rev[(size_t)i] = r; }
    }
    void run(float *re, float *im) const {
        for (int i = 0; i < N; i++) if (rev[(size_t)i] > i) { std::swap(re[i], re[rev[(size_t)i]]); std::swap(im[i], im[rev[(size_t)i]]); }
        for (int len = 2; len <= N; len <<= 1) {
            int h = len / 2, st = N / len;
            for (int i = 0; i < N; i += len) for (int k = 0; k < h; k++) {
                float wr = c[(size_t)(k * st)], wi = s[(size_t)(k * st)], xr = re[i + k + h] * wr - im[i + k + h] * wi, xi = re[i + k + h] * wi + im[i + k + h] * wr;
                re[i + k + h] = re[i + k] - xr; im[i + k + h] = im[i + k] - xi; re[i + k] += xr; im[i + k] += xi;
            }
        }
    }
};
struct Run { int L = 0, a = 0, b = 0; double mean = 0; int len() const { return b - a; } };
}

Verses findVerses(const std::string &in, Progress &pg) {
    Verses R; WavMap w;
    if (!w.open(in) || w.frames < (int64_t)SR * 20) return R;
    // 12kHz 한 줄로 줄인다. 아주 긴 파일은 처음 15분만 본다
    const size_t len = (size_t)(std::min<int64_t>(w.frames, (int64_t)SR * 900) / 4); std::vector<float> x(len);
    for (size_t i = 0; i < len; i++) { float v = 0; for (int k = 0; k < 4; k++) v += w.at((int64_t)i * 4 + k, 0) + w.at((int64_t)i * 4 + k, 1); x[i] = v / 8; }
    const int hop = (int)(RATE * HOP), nf = std::max(1, (int)((len - N) / (size_t)hop) + 1);
    // 0.05초마다 12음의 세기와 소리 크기
    std::vector<float> ch((size_t)nf * 12, 0.f), rms((size_t)nf), win(N), re(N), im(N); std::vector<int> pc(N / 2, -1); const Fft f;
    for (int i = 0; i < N; i++) win[(size_t)i] = (float)(.5 - .5 * cos(2 * M_PI * i / N));
    for (int k = 1; k < N / 2; k++) { double hz = (double)k * RATE / N; if (hz >= 65 && hz <= 2100) pc[(size_t)k] = (((int)lround(12 * log2(hz / 440)) % 12) + 21) % 12; }
    for (int t = 0; t < nf; t++) {
        double e = 0; for (int i = 0; i < N; i++) { float v = x[(size_t)(t * hop + i)]; e += v * v; re[(size_t)i] = v * win[(size_t)i]; im[(size_t)i] = 0; }
        rms[(size_t)t] = (float)sqrt(e / N); f.run(re.data(), im.data());
        for (int k = 1; k < N / 2; k++) if (pc[(size_t)k] >= 0) ch[(size_t)(t * 12 + pc[(size_t)k])] += log1pf(1000 * hypotf(re[(size_t)k], im[(size_t)k]) / N);
        if (pg.cancel) return R;
    }
    float peak = *std::max_element(rms.begin(), rms.end()), quiet = peak * .03f; if (peak < 1e-4f) return R;
    int s0 = 0, e0 = nf - 1; while (s0 < nf - 1 && rms[(size_t)s0] < quiet) s0++; while (e0 > s0 && rms[(size_t)e0] < quiet) e0--;
    R.start = s0 * HOP; R.end = e0 * HOP + (double)N / RATE / 2;
    // 0.5초 평균에서 평균을 빼고 크기를 1로 맞춘다
    std::vector<float> C((size_t)nf * 12);
    for (int t = 0; t < nf; t++) {
        double v[12] = {}, m = 0, n = 0; for (int u = std::max(0, t - 5); u <= std::min(nf - 1, t + 5); u++) for (int p = 0; p < 12; p++) v[p] += ch[(size_t)(u * 12 + p)];
        for (double q : v) m += q / 12;
        for (double &q : v) { q -= m; n += q * q; }
        n = sqrt(n); if (n <= 0) n = 1;
        for (int p = 0; p < 12; p++) C[(size_t)(t * 12 + p)] = (float)(v[p] / n);
    }
    // 간격 L 만큼 떨어진 두 곳이 오래 비슷한 구간
    constexpr int step = 2; const int W = (int)lround(2 / (HOP * step)), maxGap = (int)lround(1.5 / (HOP * step)); std::vector<float> sim; std::vector<Run> cs;
    const int minLag = (int)lround(10 / HOP), maxLag = (int)lround((e0 - s0) * .85);
    for (int L = minLag; L <= maxLag; L += step) {
        const int n = (e0 - L - s0) / step; if (n <= W) continue;
        sim.resize((size_t)n);
        for (int i = 0; i < n; i++) { const float *p = &C[(size_t)((s0 + i * step) * 12)], *q = p + L * 12; float d = 0; for (int k = 0; k < 12; k++) d += p[k] * q[k]; sim[(size_t)i] = d; }
        double acc = 0; int st = -1, gap = 0, last = -1, ba = 0, bb = -1;
        for (int i = 0; i < n; i++) {
            acc += sim[(size_t)i]; if (i >= W) acc -= sim[(size_t)(i - W)];
            const int c = i - (W >> 1);
            if (i >= W - 1 && acc / W > .62) { if (st < 0) st = c; last = c; gap = 0; }
            else if (st >= 0 && ++gap > maxGap) { if (bb < 0 || last - st > bb - ba) { ba = st; bb = last; } st = -1; }
        }
        if (st >= 0 && (bb < 0 || last - st > bb - ba)) { ba = st; bb = last; }
        if (bb < 0) continue;
        double m = 0; for (int i = ba; i <= bb; i++) m += sim[(size_t)std::min(n - 1, std::max(0, i))];
        cs.push_back({L, s0 + ba * step, s0 + bb * step, m / (bb - ba + 1)});
        if (pg.cancel) return R;
    }
    std::stable_sort(cs.begin(), cs.end(), [](const Run &a, const Run &b) { return a.len() > b.len(); });
    // 1/1000초마다 소리가 커지는 정도. 절의 경계를 박자에 정확히 맞출 때 쓴다
    const int nms = (int)(len / 12); std::vector<float> on((size_t)nms, 0.f), env((size_t)nms); double acc = 0; float prev = 0;
    for (int t = 0; t < nms; t++) { float e = 0; for (int i = t * 12; i < t * 12 + 12; i++) e += x[(size_t)i] * x[(size_t)i]; env[(size_t)t] = sqrtf(e / 12); acc += env[(size_t)t]; if (t >= 10) acc -= env[(size_t)(t - 10)]; float s = (float)(acc / 10); if (t) on[(size_t)t] = std::max(0.f, s - prev); prev = s; }
    auto lag = [&](double a, double dur, double L0) {
        int A = std::max(0, (int)lround(a * 1000)), B = A + (int)lround(dur * 1000), l0 = (int)lround(L0 * 1000), best = l0; double bs = -1;
        for (int L = l0 - 150; L <= l0 + 150; L++) { double s = 0; for (int t = A; t < B && t + L < nms; t++) if (t + L >= 0) s += on[(size_t)t] * on[(size_t)(t + L)]; if (s > bs) { bs = s; best = L; } }
        return best / 1000.;
    };
    // 절은 전주 바로 뒤부터 되풀이된다. 곡 중간의 후렴만 되풀이되는 것은 뺀다
    const double early = std::max(30., (double)len / RATE * .25) / HOP; const Run *top = nullptr;
    for (auto &c : cs) if (c.a - s0 <= early) { top = &c; break; }
    if (top && top->len() * HOP >= 15) {
        const Run *pick = top;
        for (auto &c : cs) if (c.L < pick->L && c.len() >= top->len() * .55 && c.mean > .55 && c.a - s0 <= early) { double k = (double)pick->L / c.L; if (fabs(k - lround(k)) < .06 && lround(k) >= 2) pick = &c; }
        // 간격이 조금 짧으면 더 길게 비슷해 보이므로, 가까운 간격 가운데 가장 닮은 것을 고른다
        { const Run *q = pick; for (auto &c : cs) if (abs(c.L - pick->L) * HOP <= 1.5 && c.len() >= pick->len() * .85 && c.a - s0 <= early && c.mean > q->mean) q = &c; pick = q; }
        // 처음부터 끝까지 같은 소리가 이어지는 것(잡음이나 한 음)은 절이 아니다
        double v[12] = {}, bg = 0; for (int t = s0; t <= e0; t++) for (int p = 0; p < 12; p++) v[p] += C[(size_t)(t * 12 + p)] / (e0 - s0 + 1);
        for (double q : v) bg += q * q;
        if (pick->mean - bg < .15) return R;
        const double P = pick->L * HOP, A = pick->a * HOP, E = (pick->b + pick->L) * HOP; const int k = std::max(1, (int)floor((E - A) / P + .1));
        double S = A + std::max(0., std::min(.5, E - A - k * P));
        if (A - R.start < 3) {
            // 전주가 절의 끝 소절과 같으면 전주부터 되풀이되는 것으로 보인다. 마지막 절의 끝에서 거꾸로 세어 1절의 처음을 찾는다
            const double rem = E - A - k * P; const Run *c = nullptr;
            if (rem > 3) S = A + rem;
            // 절 사이마다 전주가 다시 나오는 곡: 전주는 바로 앞 절의 끝 소절과도 같다
            else { for (auto &q : cs) if ((q.a - s0) * HOP < 3 && q.len() * HOP >= 4 && q.len() * HOP < P * .5 && fabs((q.L + q.len()) * HOP - P) < 2.5 && (!c || q.mean > c->mean)) c = &q; if (c) S = c->b * HOP; }
        }
        const double D2 = lag(S, 5, P), D1 = k > 1 ? lag(S + D2 - 5, 5, (k - 1) * P) : 0;
        R.bounds.push_back(S); for (int j = 1; j < k; j++) R.bounds.push_back(j == 1 ? S + D2 : S + lag(S, 5, j * P));
        R.bounds.push_back(S + D2 + D1); R.score = pick->mean; return R;
    }
    // 한 절뿐이면 전주와 같은 소리가 뒤에서 다시 나오는 곳이 절의 끝이다
    const Run *b = nullptr;
    std::stable_sort(cs.begin(), cs.end(), [](const Run &p, const Run &q) { return p.L < q.L; });
    for (auto &c : cs) if (abs(c.a - s0) * HOP < 3 && c.len() * HOP >= 4 && c.L >= (e0 - s0) * .4 && (!b || c.len() > b->len())) b = &c;
    if (b) { const double e = b->b * HOP, P = lag(std::max(0., e - 5), std::min(5., e), b->L * HOP); R.bounds = {e, e + P}; R.score = b->mean; }
    return R;
}
}
