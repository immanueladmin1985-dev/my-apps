// 실제 공간의 울림 파일을 소리에 입힌다. 울림을 512칸씩 나눠, 한꺼번에 몰리지 않게 조금씩 계산한다.
#pragma once
#include <cmath>
#include <complex>
#include <map>
#include <memory>
#include <mutex>
#include <string>
#include <vector>
#include "wav.h"

namespace rs {
struct Fft1k {
    static constexpr int N = 1024;
    float cs[N / 2], sn[N / 2]; int rev[N];
    Fft1k() {
        for (int i = 0; i < N / 2; i++) { cs[i] = (float)cos(2 * M_PI * i / N); sn[i] = (float)-sin(2 * M_PI * i / N); }
        for (int i = 0; i < N; i++) { int r = 0; for (int b = 0; b < 10; b++) if (i >> b & 1) r |= 1 << (9 - b); rev[i] = r; }
    }
    void run(float *re, float *im) const {
        for (int i = 0; i < N; i++) if (rev[i] > i) { std::swap(re[i], re[rev[i]]); std::swap(im[i], im[rev[i]]); }
        for (int len = 2; len <= N; len <<= 1) {
            int h = len / 2, st = N / len;
            for (int i = 0; i < N; i += len) for (int k = 0; k < h; k++) {
                float wr = cs[k * st], wi = sn[k * st], xr = re[i + k + h] * wr - im[i + k + h] * wi, xi = re[i + k + h] * wi + im[i + k + h] * wr;
                re[i + k + h] = re[i + k] - xr; im[i + k + h] = im[i + k] - xi; re[i + k] += xr; im[i + k] += xi;
            }
        }
    }
    static const Fft1k &get() { static const Fft1k f; return f; }
};

struct Impulse {
    static constexpr int B = 512, K = B + 1;
    int parts = 0;
    // 칸마다 왼쪽 실수·허수, 오른쪽 실수·허수
    std::vector<float> h;
    double sec = 0;
    static std::shared_ptr<const Impulse> load(const std::string &path) {
        static std::mutex m; static std::map<std::string, std::weak_ptr<const Impulse>> cache;
        std::lock_guard<std::mutex> g(m);
        if (auto c = cache[path].lock()) return c;
        WavMap w;
        if (path.empty() || path == "-" || !w.open(path)) return nullptr;
        int64_t n = std::min<int64_t>(w.frames, 6 * SR);
        double e = 0;
        for (int64_t i = 0; i < n; i++) { double a = w.at(i, 0), b = w.at(i, 1); e += (a * a + b * b) * 0.5; }
        if (e < 1e-12) return nullptr;
        auto r = std::make_shared<Impulse>();
        float s = (float)(0.8 / sqrt(e));
        r->parts = (int)((n + B - 1) / B); r->sec = (double)n / SR; r->h.assign((size_t)r->parts * K * 4, 0.f);
        const Fft1k &f = Fft1k::get(); std::vector<float> re(1024), im(1024);
        for (int p = 0; p < r->parts; p++) {
            std::fill(re.begin(), re.end(), 0.f); std::fill(im.begin(), im.end(), 0.f);
            for (int i = 0; i < B; i++) {
                int64_t q = (int64_t)p * B + i; if (q >= n) break;
                // 너무 긴 파일은 끝을 서서히 줄인다
                float fo = q > n - 4800 ? (float)(n - q) / 4800.f : 1.f;
                re[(size_t)i] = w.at(q, 0) * s * fo; im[(size_t)i] = w.at(q, 1) * s * fo;
            }
            f.run(re.data(), im.data());
            float *o = &r->h[(size_t)p * K * 4];
            for (int k = 0; k < K; k++) {
                int j = (1024 - k) & 1023; float ar = re[(size_t)k], ai = im[(size_t)k], br = re[(size_t)j], bi = -im[(size_t)j];
                o[k] = (ar + br) * 0.5f; o[K + k] = (ai + bi) * 0.5f; o[2 * K + k] = (ai - bi) * 0.5f; o[3 * K + k] = (br - ar) * 0.5f;
            }
        }
        cache[path] = r;
        return r;
    }
};

class Conv {
public:
    explicit Conv(std::shared_ptr<const Impulse> i) : h(std::move(i)), x((size_t)h->parts * K * 4, 0.f), acc(K * 4, 0.f), in(2, std::vector<float>(1024, 0.f)), out(2, std::vector<float>(B, 0.f)) {}
    double seconds() const { return h->sec; }
    void run(float *l, float *r, int n) {
        for (int i = 0; i < n; i++) {
            in[0][(size_t)(B + fill)] = l[i]; in[1][(size_t)(B + fill)] = r[i];
            l[i] = out[0][(size_t)fill]; r[i] = out[1][(size_t)fill];
            if (++fill == B) { sum(h->parts); block(); }
        }
        if (fill) sum(1 + (int)((int64_t)(h->parts - 1) * fill / B));
    }
private:
    static constexpr int B = Impulse::B, K = Impulse::K;
    static void mul(const float *a, const float *b, float *o) {
        for (int c = 0; c < 2; c++) {
            const float *__restrict ar = a + c * 2 * K, *__restrict ai = ar + K, *__restrict br = b + c * 2 * K, *__restrict bi = br + K; float *__restrict orr = o + c * 2 * K, *__restrict oi = orr + K;
            for (int k = 0; k < K; k++) { orr[k] += ar[k] * br[k] - ai[k] * bi[k]; oi[k] += ar[k] * bi[k] + ai[k] * br[k]; }
        }
    }
    // 이번 칸이 다 차기 전에 할 수 있는 몫(지나간 칸들)을 미리 더해 둔다
    void sum(int upto) { for (; next < upto; next++) mul(&x[(size_t)(((head - next) % h->parts + h->parts) % h->parts) * K * 4], &h->h[(size_t)next * K * 4], acc.data()); }
    void block() {
        const Fft1k &f = Fft1k::get(); float re[1024], im[1024];
        memcpy(re, in[0].data(), sizeof re); memcpy(im, in[1].data(), sizeof im);
        f.run(re, im);
        float *o = &x[(size_t)head * K * 4];
        for (int k = 0; k < K; k++) { int j = (1024 - k) & 1023; float ar = re[k], ai = im[k], br = re[j], bi = -im[j]; o[k] = (ar + br) * 0.5f; o[K + k] = (ai + bi) * 0.5f; o[2 * K + k] = (ai - bi) * 0.5f; o[3 * K + k] = (br - ar) * 0.5f; }
        mul(o, h->h.data(), acc.data());
        // 왼쪽은 실수, 오른쪽은 허수에 실어 한 번에 되돌린다 (켤레를 써서 같은 변환을 거꾸로 쓴다)
        for (int k = 0; k < 1024; k++) {
            int q = k <= B ? k : 1024 - k; float s = k <= B ? 1.f : -1.f;
            float lr = acc[(size_t)q], li = s * acc[(size_t)(K + q)], rr = acc[(size_t)(2 * K + q)], ri = s * acc[(size_t)(3 * K + q)];
            re[k] = lr - ri; im[k] = -(li + rr);
        }
        f.run(re, im);
        for (int i = 0; i < B; i++) { out[0][(size_t)i] = re[B + i] / 1024.f; out[1][(size_t)i] = -im[B + i] / 1024.f; }
        for (auto &c : in) memcpy(c.data(), c.data() + B, sizeof(float) * B);
        std::fill(acc.begin(), acc.end(), 0.f); head = (head + 1) % h->parts; next = 1; fill = 0;
    }
    std::shared_ptr<const Impulse> h;
    std::vector<float> x, acc; std::vector<std::vector<float>> in, out;
    int fill = 0, head = 0, next = 1;
};
}
