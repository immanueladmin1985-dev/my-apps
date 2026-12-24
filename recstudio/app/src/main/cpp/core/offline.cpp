#include "offline.h"
#include "../vendor/stretch/signalsmith-stretch.h"
extern "C" {
#include "../vendor/rnnoise/include/rnnoise.h"
}
#include "../vendor/lame/lame.h"

namespace rs {
using cf = std::complex<float>;

static void fft(std::vector<cf> &a, bool inv) {
    size_t n = a.size();
    for (size_t i = 1, j = 0; i < n; i++) { size_t b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) std::swap(a[i], a[j]); }
    static std::vector<cf> tw; static size_t twn = 0;
    if (twn != n) { tw.resize(n / 2); for (size_t i = 0; i < n / 2; i++) tw[i] = std::polar(1.f, -2.f * (float)M_PI * (float)i / (float)n); twn = n; }
    for (size_t len = 2; len <= n; len <<= 1) {
        size_t st = n / len;
        for (size_t i = 0; i < n; i += len) for (size_t k = 0; k < len / 2; k++) {
            cf w = inv ? std::conj(tw[k * st]) : tw[k * st], u = a[i + k], v = a[i + k + len / 2] * w;
            a[i + k] = u + v; a[i + k + len / 2] = u - v;
        }
    }
}

bool resampleTo48k(const std::string &in, const std::string &out, Progress &pg) {
    WavMap w;
    if (!w.open(in) || w.rate < 4000 || w.rate > 400000) return false;
    int ch = std::min(2, w.ch);
    WavWriter o;
    if (!o.open(out, ch, 24)) return false;
    double step = (double)w.rate / SR;
    int64_t n = (int64_t)((double)w.frames / step);
    std::vector<float> buf(8192 * 2);
    // 창을 씌운 sinc 표. 표본율을 낮출 때는 그만큼 넓혀 접힘 잡음을 막는다
    const int PH = 512; double cut = step > 1 ? 0.96 / step : 0.96; int half = (int)ceil(24 / std::min(1.0, cut));
    std::vector<float> tab((size_t)((PH + 1) * half * 2));
    if (w.rate != SR) for (int p = 0; p <= PH; p++) for (int k = 0; k < half * 2; k++) {
        double x = k - half + 1 - (double)p / PH, s = fabs(x) < 1e-9 ? cut : sin(M_PI * x * cut) / (M_PI * x), u = x / half;
        double win = fabs(u) >= 1 ? 0 : 0.42 + 0.5 * cos(M_PI * u) + 0.08 * cos(2 * M_PI * u);
        tab[(size_t)(p * half * 2 + k)] = (float)(s * win);
    }
    for (int64_t i = 0; i < n;) {
        int64_t m = std::min<int64_t>(8192, n - i);
        for (int64_t j = 0; j < m; j++) {
            if (w.rate == SR) { for (int c = 0; c < ch; c++) buf[(size_t)(j * ch + c)] = w.at(i + j, c); continue; }
            double x = (double)(i + j) * step; int64_t b = (int64_t)x; double fr = (x - (double)b) * PH; int p = (int)fr; float mix = (float)(fr - p);
            const float *t0 = &tab[(size_t)(p * half * 2)], *t1 = t0 + half * 2;
            for (int c = 0; c < ch; c++) {
                float s = 0;
                for (int k = 0; k < half * 2; k++) { int64_t q = b + k - half + 1; if (q >= 0 && q < w.frames) s += w.at(q, c) * (t0[k] + (t1[k] - t0[k]) * mix); }
                buf[(size_t)(j * ch + c)] = s;
            }
        }
        if (!o.write(buf.data(), m) || pg.cancel) return false;
        i += m; pg.done = (float)i / (float)std::max<int64_t>(1, n);
    }
    o.close();
    return !o.failed;
}

static void hann(std::vector<float> &w) { for (size_t i = 0; i < w.size(); i++) w[i] = sqrtf(0.5f - 0.5f * cosf(2 * (float)M_PI * (float)i / (float)w.size())); }

static bool denoiseSteady(const WavMap &w, WavWriter &o, float amount, Progress &pg) {
    const int N = 2048, H = 512, B = N / 2 + 1; int ch = std::min(2, w.ch);
    std::vector<float> win(N); hann(win);
    int64_t hops = w.frames / H + 5;
    // 1) 곡 전체에서 가장 조용한 순간들을 모아 바탕 잡음의 모양을 안다
    std::vector<std::vector<float>> mag; std::vector<std::pair<float, int>> level;
    int64_t skip = std::max<int64_t>(1, hops / 1500);
    std::vector<cf> x((size_t)N);
    for (int64_t h = 0; h * H + N <= w.frames; h += skip) {
        float e = 0;
        for (int i = 0; i < N; i++) { float s = w.at(h * H + i, 0); if (ch == 2) s = (s + w.at(h * H + i, 1)) * 0.5f; e += s * s; x[(size_t)i] = s * win[(size_t)i]; }
        // 녹음 앞뒤의 완전한 무음은 잡음 견본이 아니다
        if (e < 1e-9f) continue;
        fft(x, false);
        std::vector<float> m((size_t)B); for (int k = 0; k < B; k++) m[(size_t)k] = std::norm(x[(size_t)k]);
        level.push_back({e, (int)mag.size()}); mag.push_back(std::move(m));
        if (pg.cancel) return false;
        pg.done = 0.3f * (float)(h * H) / (float)w.frames;
    }
    std::vector<float> noise((size_t)B, 0.f);
    if (!level.empty()) {
        std::sort(level.begin(), level.end());
        size_t take = std::max<size_t>(1, std::min<size_t>(level.size(), std::max<size_t>(6, level.size() / 12)));
        take = std::min(take, level.size());
        for (size_t i = 0; i < take; i++) for (int k = 0; k < B; k++) noise[(size_t)k] += mag[(size_t)level[i].second][(size_t)k] / (float)take;
        std::vector<float> sm = noise;
        for (int k = 0; k < B; k++) { float s = 0; int c = 0; for (int j = std::max(0, k - 2); j <= std::min(B - 1, k + 2); j++) { s += noise[(size_t)j]; c++; } sm[(size_t)k] = std::max(noise[(size_t)k], s / (float)c); }
        noise = sm;
    }
    mag.clear();
    // 2) 그 모양만큼만 깎는다. 다 지우지 않고 바닥을 남겨야 물방울 같은 소리가 안 난다
    float floorG = db2g(-6 - 20 * amount), over = 1.5f + 2.5f * amount;
    std::vector<std::vector<float>> ola((size_t)ch, std::vector<float>((size_t)N, 0.f)), gp((size_t)ch, std::vector<float>((size_t)B, 1.f)), snr((size_t)ch, std::vector<float>((size_t)B, 1.f));
    std::vector<float> outb((size_t)(H * ch)), g((size_t)B);
    int64_t written = 0;
    for (int64_t h = -3; written < w.frames; h++) {
        for (int c = 0; c < ch; c++) {
            for (int i = 0; i < N; i++) { int64_t q = h * H + i; x[(size_t)i] = q >= 0 && q < w.frames ? w.at(q, c) * win[(size_t)i] : 0.f; }
            fft(x, false);
            for (int k = 0; k < B; k++) {
                float p = std::norm(x[(size_t)k]), nn = noise[(size_t)k] * over + 1e-12f, post = p / nn;
                float &pr = snr[(size_t)c][(size_t)k];
                float prio = 0.94f * pr + 0.06f * std::max(0.f, post - 1);
                float gain = std::max(floorG, prio / (1 + prio));
                pr = gain * gain * post;
                g[(size_t)k] = gain;
            }
            for (int k = 0; k < B; k++) {
                float a = g[(size_t)std::max(0, k - 1)], b = g[(size_t)k], d = g[(size_t)std::min(B - 1, k + 1)], v = std::max(b, (a + b + d) / 3);
                float &gq = gp[(size_t)c][(size_t)k];
                gq += (v - gq) * (v > gq ? 0.8f : 0.35f);
                x[(size_t)k] *= gq; if (k > 0 && k < N / 2) x[(size_t)(N - k)] = std::conj(x[(size_t)k]);
            }
            fft(x, true);
            auto &ol = ola[(size_t)c];
            for (int i = 0; i < N; i++) ol[(size_t)i] += x[(size_t)i].real() * win[(size_t)i] / (float)N * 0.5f;
            for (int i = 0; i < H; i++) outb[(size_t)(i * ch + c)] = ol[(size_t)i];
            std::copy(ol.begin() + H, ol.end(), ol.begin()); std::fill(ol.end() - H, ol.end(), 0.f);
        }
        if (h >= 0) {
            int64_t m = std::min<int64_t>(H, w.frames - written);
            if (!o.write(outb.data(), m)) return false;
            written += m;
        }
        if (pg.cancel) return false;
        pg.done = 0.3f + 0.7f * (float)written / (float)w.frames;
    }
    return true;
}

bool denoise(const std::string &in, const std::string &out, int mode, float amount, Progress &pg) {
    WavMap w; WavWriter o;
    if (!w.open(in) || !o.open(out, std::min(2, w.ch), 24)) return false;
    if (mode == 0) { bool ok = denoiseSteady(w, o, amount, pg); o.close(); return ok && !o.failed; }
    int ch = std::min(2, w.ch); const int F = 480;
    std::vector<DenoiseState *> st; for (int c = 0; c < ch; c++) st.push_back(rnnoise_create(nullptr));
    std::vector<float> b((size_t)(F * ch)); float x[F], y[F];
    bool ok = true;
    // 이 모델은 결과가 한 마디(480) 늦게 나온다
    for (int64_t i = 0; i < w.frames + F && ok; i += F) {
        for (int c = 0; c < ch; c++) {
            for (int k = 0; k < F; k++) x[k] = i + k < w.frames ? w.at(i + k, c) * 32768.f : 0.f;
            rnnoise_process_frame(st[(size_t)c], y, x);
            for (int k = 0; k < F; k++) {
                int64_t q = i + k - F; float dry = q >= 0 && q < w.frames ? w.at(q, c) : 0.f;
                b[(size_t)(k * ch + c)] = y[k] / 32768.f * amount + dry * (1 - amount);
            }
        }
        if (i >= F) ok = o.write(b.data(), std::min<int64_t>(F, w.frames - (i - F)));
        if (pg.cancel) ok = false;
        pg.done = (float)i / (float)(w.frames + F);
    }
    for (auto *s : st) rnnoise_destroy(s);
    o.close();
    return ok && !o.failed;
}

// YIN. 소리의 높이(Hz), 높이를 알 수 없으면 0
double detectPitch(const float *x, int W) {
    const int lo = SR / 1000, hi = SR / 65;
    static thread_local std::vector<float> d; d.assign((size_t)hi + 2, 1.f);
    double run = 0, e = 0;
    for (int i = 0; i < W; i += 4) e += x[i] * x[i];
    if (e / (W / 4) < 1e-6) return 0;
    for (int t = 1; t <= hi; t++) {
        float s = 0;
        for (int i = 0; i < W; i += 4) { float q = x[i] - x[i + t]; s += q * q; }
        run += s; d[(size_t)t] = run > 0 ? (float)(s * t / run) : 1.f;
    }
    int best = 0; 
    for (int t = lo; t < hi; t++) if (d[(size_t)t] < 0.13f) { while (t < hi && d[(size_t)t + 1] < d[(size_t)t]) t++; best = t; break; }
    if (!best) { float m = 0.25f; for (int t = lo; t < hi; t++) if (d[(size_t)t] < m) { m = d[(size_t)t]; best = t; } }
    if (!best || best >= hi) return 0;
    double a = d[(size_t)best - 1], b = d[(size_t)best], c = d[(size_t)best + 1], den = a - 2 * b + c;
    return SR / (best + (fabs(den) > 1e-9 ? (a - c) / 2 / den : 0));
}

static const int SCALES[5][12] = {
    {1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1},   // 장조
    {1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0},   // 단조
    {1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1},   // 모든 음
    {1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0},   // 장조 5음
    {1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0}};  // 단조 5음

bool tune(const std::string &in, const std::string &out, const TuneOpt &o, Progress &pg) {
    WavMap w; WavWriter wr;
    if (!w.open(in) || !wr.open(out, std::min(2, w.ch), 24)) return false;
    const int ch = std::min(2, w.ch), H = 480, W = 1536, HI = SR / 65 + 2;
    int64_t frames = w.frames / H + 1;
    // 1) 10ms마다 소리의 높이를 잰다
    std::vector<float> note((size_t)frames, -1.f), x((size_t)(W + HI));
    for (int64_t f = 0; f < frames; f++) {
        int64_t s = f * H + H / 2 - (W + HI / 3) / 2;
        for (int i = 0; i < W + HI; i++) { int64_t q = s + i; float v = 0; if (q >= 0 && q < w.frames) { v = w.at(q, 0); if (ch == 2) v = (v + w.at(q, 1)) * 0.5f; } x[(size_t)i] = v; }
        double hz = detectPitch(x.data(), W);
        if (hz > 0) note[(size_t)f] = (float)(69 + 12 * log2(hz / 440));
        if (pg.cancel) return false;
        pg.done = 0.6f * (float)f / (float)frames;
    }
    // 한두 칸만 튄 값(옥타브 착각)은 버린다
    for (size_t f = 1; f + 1 < note.size(); f++) if (note[f] >= 0 && fabsf(note[f] - note[f - 1]) > 5 && fabsf(note[f] - note[f + 1]) > 5) note[f] = -1;
    // 2) 이어진 한 음씩 묶어 가운데 높이를 구하고, 고른 조에서 가장 가까운 음을 목표로 삼는다
    std::vector<float> shift((size_t)frames, 0.f);
    int sc = std::max(0, std::min(4, o.scale));
    auto nearest = [&](float m) { float best = m, bd = 99; for (int q = (int)m - 3; q <= (int)m + 4; q++) if (SCALES[sc][(((q - o.key) % 12) + 12) % 12] && fabsf((float)q - m) < bd) { bd = fabsf((float)q - m); best = (float)q; } return best; };
    for (size_t f = 0; f < note.size();) {
        if (note[f] < 0) { f++; continue; }
        size_t e = f; double sum = 0; int n = 0;
        while (e < note.size() && note[e] >= 0 && (n < 4 || fabs(note[e] - sum / n) < 0.85)) {
            // 최근 0.3초 평균을 기준으로 음이 바뀌었는지 본다
            if (n >= 30) { sum -= sum / n; n--; }
            sum += note[e]; n++; e++;
        }
        std::vector<float> v(note.begin() + (long)f, note.begin() + (long)e);
        std::nth_element(v.begin(), v.begin() + (long)(v.size() / 2), v.end());
        float mid = v[v.size() / 2], goal = nearest(mid);
        for (size_t k = f; k < e; k++) shift[k] = (o.robot ? goal - note[k] : e - f >= 6 ? goal - mid : 0.f) * o.amount;
        f = e;
    }
    // 끊긴 자리는 앞뒤 값으로 부드럽게 잇는다
    int R = o.robot ? 1 : 4; std::vector<float> sm = shift;
    for (int64_t f = 0; f < frames; f++) { float s = 0; int c = 0; for (int64_t k = std::max<int64_t>(0, f - R); k <= std::min(frames - 1, f + R); k++) { s += shift[(size_t)k]; c++; } sm[(size_t)f] = s / (float)c; }
    // 3) 그만큼 높이를 옮긴다. 늦게 나오는 만큼 앞을 미리 본다
    signalsmith::stretch::SignalsmithStretch<float> st;
    st.presetDefault(ch, SR);
    int il = st.inputLatency(), ol = st.outputLatency(); int64_t lat = il + ol, total = w.frames + lat, done = 0;
    std::vector<std::vector<float>> ib((size_t)ch, std::vector<float>((size_t)H)), ob = ib;
    std::vector<float *> ip, op; for (int c = 0; c < ch; c++) { ip.push_back(ib[(size_t)c].data()); op.push_back(ob[(size_t)c].data()); }
    std::vector<float> mix((size_t)(H * ch));
    for (int64_t i = 0; i < total; i += H) {
        for (int c = 0; c < ch; c++) for (int k = 0; k < H; k++) ib[(size_t)c][(size_t)k] = i + k < w.frames ? w.at(i + k, c) : 0.f;
        int64_t f = std::max<int64_t>(0, std::min(frames - 1, (i - il) / H));
        st.setTransposeSemitones(sm[(size_t)f], 9000.f / SR);
        st.setFormantFactor(1, true);
        st.process(ip, H, op, H);
        int64_t a = std::max<int64_t>(0, lat - i), m = std::min<int64_t>(H, w.frames - done + a) - a;
        if (m > 0 && a < H) {
            for (int64_t k = 0; k < m; k++) for (int c = 0; c < ch; c++) mix[(size_t)(k * ch + c)] = ob[(size_t)c][(size_t)(a + k)];
            if (!wr.write(mix.data(), m)) return false;
            done += m;
        }
        if (pg.cancel) return false;
        pg.done = 0.6f + 0.4f * (float)i / (float)total;
    }
    wr.close();
    return !wr.failed;
}

bool stretch(const std::string &in, const std::string &out, int64_t from, int64_t len, float speed, float semis, bool keepVoice, Progress &pg) {
    WavMap w; WavWriter wr;
    if (!w.open(in) || !wr.open(out, std::min(2, w.ch), 24)) return false;
    speed = std::max(0.25f, std::min(4.f, speed));
    from = std::max<int64_t>(0, std::min(from, w.frames)); len = std::min(len, w.frames - from);
    int ch = std::min(2, w.ch); int64_t outLen = (int64_t)llround((double)len / speed), done = 0;
    signalsmith::stretch::SignalsmithStretch<float> st;
    st.presetDefault(ch, SR);
    st.setTransposeSemitones(semis, 8000.f / SR);
    if (keepVoice) st.setFormantFactor(1, true);
    const int OB = 512; int il = st.inputLatency(), ol = st.outputLatency();
    std::vector<std::vector<float>> ib((size_t)ch, std::vector<float>((size_t)(OB * 5 + il + 8))), ob((size_t)ch, std::vector<float>((size_t)OB));
    std::vector<float *> ip, op; for (int c = 0; c < ch; c++) { ip.push_back(ib[(size_t)c].data()); op.push_back(ob[(size_t)c].data()); }
    std::vector<float> mix((size_t)(OB * ch));
    auto get = [&](int64_t q, int c) { return q >= 0 && q < len ? w.at(from + q, c) : 0.f; };
    // 앞부분을 먼저 채워 결과의 첫 소리가 정확히 처음에 오게 한다
    for (int c = 0; c < ch; c++) for (int k = 0; k < il; k++) ib[(size_t)c][(size_t)k] = get(k - (int64_t)0, c);
    st.seek(ip, il, speed);
    double inPos = il; int64_t used = il, skip = ol;
    while (done < outLen) {
        inPos += OB * (double)speed;
        int64_t to = (int64_t)llround(inPos); int m = (int)(to - used);
        for (int c = 0; c < ch; c++) for (int k = 0; k < m; k++) ib[(size_t)c][(size_t)k] = get(used + k, c);
        used = to;
        st.process(ip, m, op, OB);
        int64_t a = std::min<int64_t>(OB, skip), n = std::min<int64_t>(OB - a, outLen - done);
        skip -= a;
        for (int64_t k = 0; k < n; k++) for (int c = 0; c < ch; c++) mix[(size_t)(k * ch + c)] = ob[(size_t)c][(size_t)(a + k)];
        if (n > 0 && !wr.write(mix.data(), n)) return false;
        done += std::max<int64_t>(0, n);
        if (pg.cancel) return false;
        pg.done = (float)done / (float)std::max<int64_t>(1, outLen);
    }
    wr.close();
    return !wr.failed;
}

std::vector<uint8_t> peaks(const std::string &in) {
    WavMap w; std::vector<uint8_t> r;
    if (!w.open(in)) return r;
    int H = std::max(1, w.rate / 100);
    r.reserve((size_t)(w.frames / H + 1));
    for (int64_t i = 0; i < w.frames; i += H) {
        float m = 0; int64_t e = std::min(w.frames, i + H);
        for (int64_t k = i; k < e; k++) { m = std::max(m, fabsf(w.at(k, 0))); if (w.ch > 1) m = std::max(m, fabsf(w.at(k, 1))); }
        r.push_back((uint8_t)std::min(255.f, sqrtf(m) * 255.f));
    }
    return r;
}

bool renderMix(const std::string &state, const std::string &out, const RenderOpt &o, Progress &pg, std::string &err) {
    Builder b; auto s = b.build(state);
    if (!b.missing.empty()) { err = "missing"; return false; }
    Mixer mx; mx.master.snapVol(s->master);
    if (o.only >= 0) { MasterParams m; s->master = m; mx.master.snapVol(m); }
    int64_t from = std::max<int64_t>(0, o.from), end = o.to > 0 ? o.to : s->end, tail = 0;
    if (o.to <= 0) for (auto &t : s->tracks) if (!t.clips.empty()) tail = std::max(tail, TrackFx::tail(t.p));
    if (end <= from) { err = "empty"; return false; }
    int64_t total = end - from + (o.to > 0 ? 0 : tail), done = -Master::LOOK, quiet = 0;
    WavWriter wr; FILE *mp = nullptr; lame_t lm = nullptr; std::vector<unsigned char> mb(20000);
    if (o.format == "mp3") {
        mp = fopen(out.c_str(), "w+b"); lm = lame_init();
        if (!mp || !lm) { if (mp) fclose(mp); if (lm) lame_close(lm); err = "file"; return false; }
        lame_set_in_samplerate(lm, SR); lame_set_num_channels(lm, 2); lame_set_mode(lm, JOINT_STEREO); lame_set_brate(lm, o.kbps); lame_set_quality(lm, 3);
        if (lame_init_params(lm) < 0) { fclose(mp); lame_close(lm); err = "mp3"; return false; }
    } else if (!wr.open(out, 2, o.format == "wav24" ? 24 : 16)) { err = "file"; return false; }
    float l[BLOCK], r[BLOCK], z[BLOCK * 2]; bool ok = true; unsigned seed = 1;
    std::vector<float> pl, pr;
    auto flush = [&]() {
        if (pl.empty()) return;
        if (lm) { int k = lame_encode_buffer_ieee_float(lm, pl.data(), pr.data(), (int)pl.size(), mb.data(), (int)mb.size()); if (k < 0 || (k > 0 && fwrite(mb.data(), 1, (size_t)k, mp) != (size_t)k)) ok = false; }
        pl.clear(); pr.clear();
    };
    for (int64_t p = from; done < total && ok; p += BLOCK) {
        int n = BLOCK; bool over = p >= end;
        if (!over && p + n > end && o.to > 0) n = (int)(end - p);
        mx.render(*s, p, l, r, n, over, o.only);
        float pk = 0; int a = 0;
        if (done < 0) { a = (int)std::min<int64_t>(n, -done); done += a; }
        int m = (int)std::min<int64_t>(n - a, total - done);
        for (int i = 0; i < m; i++) {
            float x = l[a + i], y = r[a + i]; pk = std::max(pk, std::max(fabsf(x), fabsf(y)));
            if (lm) { pl.push_back(x); pr.push_back(y); }
            else {
                if (o.format != "wav24") {
                    // 16비트로 줄일 때 생기는 거친 소리를 막는 아주 작은 잡음
                    auto rnd = [&]() { seed = seed * 1664525u + 1013904223u; return (float)(seed >> 8) / 16777216.f; };
                    x += (rnd() - rnd()) / 32768.f; y += (rnd() - rnd()) / 32768.f;
                }
                z[2 * i] = x; z[2 * i + 1] = y;
            }
        }
        if (m > 0) { if (!lm) ok = wr.write(z, m); else if (pl.size() >= 1152 * 4) flush(); done += m; }
        quiet = pk < 0.0002f ? quiet + m : 0;
        if (p > end && quiet > SR / 2) break;
        if (pg.cancel) ok = false;
        pg.done = (float)std::max<int64_t>(0, done) / (float)total;
    }
    if (lm) {
        flush();
        int k = lame_encode_flush(lm, mb.data(), (int)mb.size()); if (k > 0) fwrite(mb.data(), 1, (size_t)k, mp);
        lame_mp3_tags_fid(lm, mp); lame_close(lm);
        if (fclose(mp)) ok = false;
    } else { wr.close(); ok = ok && !wr.failed; }
    if (!ok && err.empty()) err = pg.cancel ? "cancel" : "write";
    return ok;
}
}
