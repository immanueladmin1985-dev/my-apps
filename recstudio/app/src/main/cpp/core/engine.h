// 믹서와 재생·녹음 흐름. 안드로이드와 상관없는 코드라서 컴퓨터에서 그대로 시험한다.
#pragma once
#include <atomic>
#include <condition_variable>
#include <map>
#include <memory>
#include <mutex>
#include <sstream>
#include <string>
#include <thread>
#include <chrono>
#include <vector>
#include "fx.h"
#include "wav.h"

namespace rs {
struct Clip { const WavMap *w; int64_t start, off, len; float gain; int64_t fi, fo; };
struct Auto { int64_t t; float v; };
struct TrackRt {
    std::map<int, std::shared_ptr<Node>> nodes;
    float mixNow = 1;
    float gl = -1, gr = -1;
    int64_t quiet = 0;
    std::atomic<float> peak{0};
};
struct TrackS {
    int id = 0;
    float vol = 1, pan = 0;
    bool mute = false, solo = false;
    float mix = 1;
    std::vector<FxS> fx;
    std::vector<Auto> autos;
    std::vector<Clip> clips;
    std::shared_ptr<TrackRt> rt;
};
struct Snapshot {
    MasterParams master;
    double bpm = 100;
    int beats = 4;
    bool anySolo = false;
    std::vector<TrackS> tracks;
    int64_t end = 0;
    // 녹음할 때 내 귀에만 들리는 이펙트
    int monId = -1;
    float monVol = 1, monMix = 1;
    std::vector<FxS> mon;
    Snapshot *next = nullptr;
};

// 화면이 보낸 상태 글을 읽어 믹서가 쓸 모양으로 바꾼다.
class Builder {
public:
    std::map<int, std::shared_ptr<TrackRt>> rts;
    std::map<std::string, std::shared_ptr<WavMap>> files;
    std::vector<std::string> missing;
    int monId = -1;
    std::map<int, std::shared_ptr<Node>> monNodes;

    std::unique_ptr<Snapshot> build(const std::string &text) {
        auto s = std::make_unique<Snapshot>();
        std::map<int, std::map<int, std::shared_ptr<Node>>> used; std::map<int, std::shared_ptr<Node>> usedMon;
        missing.clear();
        std::istringstream in(text);
        std::string line;
        while (std::getline(in, line)) {
            std::istringstream f(line);
            std::string k;
            if (!(f >> k)) continue;
            if (k == "M") f >> s->master.vol >> s->master.low >> s->master.mid >> s->master.high >> s->master.comp >> s->master.loud;
            else if (k == "B") { f >> s->bpm >> s->beats; if (!(s->bpm >= 20 && s->bpm <= 400)) s->bpm = 100; if (s->beats < 1) s->beats = 4; }
            else if (k == "T") {
                TrackS t;
                int m = 0, so = 0;
                f >> t.id >> t.vol >> t.pan >> m >> so;
                if (!(f >> t.mix)) t.mix = 1;
                t.mute = m != 0; t.solo = so != 0;
                auto &rt = rts[t.id];
                if (!rt) { rt = std::make_shared<TrackRt>(); rt->mixNow = t.mix; }
                if (t.id == monId) { s->monId = t.id; s->monVol = t.vol; s->monMix = t.mix; }
                t.rt = rt;
                s->anySolo |= t.solo;
                s->tracks.push_back(std::move(t));
            } else if (s->tracks.empty()) continue;
            else if (k == "F") {
                FxS x; int uid = 0, on = 0; std::string type, path;
                f >> uid >> type >> on;
                for (float &v : x.p) if (!(f >> v)) { v = 0; f.clear(); }
                if (!(f >> path)) path = "-";
                x.on = on != 0;
                auto &t = s->tracks.back();
                x.n = keep(t.rt->nodes[uid], type, path, x.p);
                if (!x.n->ok()) continue;
                used[t.id][uid] = x.n; t.fx.push_back(x);
                if (t.id == monId) { x.n = keep(monNodes[uid], type, path, x.p); usedMon[uid] = x.n; s->mon.push_back(x); }
            }
            else if (k == "A") { Auto a{}; f >> a.t >> a.v; s->tracks.back().autos.push_back(a); }
            else if (k == "C") {
                std::string path;
                Clip c{};
                f >> path >> c.start >> c.off >> c.len >> c.gain >> c.fi >> c.fo;
                auto w = file(path);
                if (!w) { missing.push_back(path); continue; }
                if (c.off < 0) { c.start -= c.off; c.len += c.off; c.off = 0; }
                c.len = std::min(c.len, w->frames - c.off);
                if (c.len <= 0) continue;
                c.w = w.get();
                c.fi = std::max<int64_t>(96, std::min(c.fi, c.len)); c.fo = std::max<int64_t>(96, std::min(c.fo, c.len));
                s->end = std::max(s->end, c.start + c.len);
                s->tracks.back().clips.push_back(c);
            }
        }
        for (auto &t : s->tracks) t.rt->nodes = used[t.id];
        monNodes = usedMon;
        return s;
    }
    static std::shared_ptr<Node> keep(std::shared_ptr<Node> &n, const std::string &type, const std::string &path, const float *p) {
        if (!n || n->type != type || n->path != path) { n = std::make_shared<Node>(type, path); n->prime(p); }
        return n;
    }
    std::shared_ptr<WavMap> file(const std::string &path) {
        auto it = files.find(path);
        if (it != files.end()) return it->second;
        auto w = std::make_shared<WavMap>();
        if (!w->open(path)) return nullptr;
        files[path] = w;
        return w;
    }
};

class Mixer {
public:
    Master master;
    std::atomic<float> peakL{0}, peakR{0};

    // 노래 위치 pos 부터 n(<=BLOCK) 프레임을 섞어 l, r 에 쓴다. silent 면 조각은 읽지 않고 여운만 낸다.
    void render(Snapshot &s, int64_t pos, float *l, float *r, int n, bool silent, int only = -1) {
        memset(l, 0, sizeof(float) * (size_t)n); memset(r, 0, sizeof(float) * (size_t)n);
        for (auto &t : s.tracks) {
            if (only >= 0 && t.id != only) continue;
            TrackRt &rt = *t.rt;
            bool off = only < 0 && (t.mute || (s.anySolo && !t.solo));
            float a0 = automation(t, pos), a1 = automation(t, pos + n);
            float base = off ? 0.f : t.vol;
            float tl = base * std::min(1.f, 1.f - t.pan), tr = base * std::min(1.f, 1.f + t.pan);
            if (rt.gl < 0) { rt.gl = tl; rt.gr = tr; }
            if (off && rt.gl < 1e-5f && rt.gr < 1e-5f) { rt.gl = rt.gr = 0; continue; }
            float bl[BLOCK] = {0}, br[BLOCK] = {0};
            bool any = false;
            if (!silent) for (auto &c : t.clips) {
                int64_t a = std::max(pos, c.start), b = std::min(pos + n, c.start + c.len);
                if (a >= b) continue;
                any = true;
                for (int64_t i = a; i < b; i++) {
                    int64_t k = i - c.start, left = c.len - 1 - k;
                    float g = c.gain;
                    if (k < c.fi) g *= curve((float)k / (float)c.fi);
                    if (left < c.fo) g *= curve((float)left / (float)c.fo);
                    bl[i - pos] += c.w->at(c.off + k, 0) * g;
                    br[i - pos] += c.w->at(c.off + k, 1) * g;
                }
            }
            if (any) rt.quiet = 0; else rt.quiet += n;
            if (!any && (t.fx.empty() || rt.quiet > chainTail(t.fx))) { rt.gl = tl; rt.gr = tr; continue; }
            runChain(t.fx, t.mix, rt.mixNow, bl, br, n);
            float pk = 0;
            for (int i = 0; i < n; i++) {
                rt.gl += (tl - rt.gl) * 0.004f; rt.gr += (tr - rt.gr) * 0.004f;
                float a = a0 + (a1 - a0) * (float)i / (float)n;
                float x = bl[i] * rt.gl * a, y = br[i] * rt.gr * a;
                pk = std::max(pk, std::max(fabsf(x), fabsf(y)));
                l[i] += x; r[i] += y;
            }
            if (pk > rt.peak.load(std::memory_order_relaxed)) rt.peak.store(pk, std::memory_order_relaxed);
        }
        master.process(l, r, n, s.master);
        float pl = 0, pr = 0;
        for (int i = 0; i < n; i++) { pl = std::max(pl, fabsf(l[i])); pr = std::max(pr, fabsf(r[i])); }
        if (pl > peakL.load(std::memory_order_relaxed)) peakL.store(pl, std::memory_order_relaxed);
        if (pr > peakR.load(std::memory_order_relaxed)) peakR.store(pr, std::memory_order_relaxed);
    }
    static float automation(const TrackS &t, int64_t pos) {
        if (t.autos.empty()) return 1.f;
        if (pos <= t.autos.front().t) return t.autos.front().v;
        if (pos >= t.autos.back().t) return t.autos.back().v;
        size_t lo = 0, hi = t.autos.size() - 1;
        while (hi - lo > 1) { size_t m = (lo + hi) / 2; if (t.autos[m].t <= pos) lo = m; else hi = m; }
        const Auto &a = t.autos[lo], &b = t.autos[hi];
        if (b.t <= a.t) return b.v;
        return a.v + (b.v - a.v) * (float)(pos - a.t) / (float)(b.t - a.t);
    }
    static inline float curve(float x) { return x * (1.5f - 0.5f * x * x); }
};

class Ring {
public:
    explicit Ring(size_t pow2) : b(pow2), mask(pow2 - 1) {}
    size_t push(const float *x, size_t n) {
        size_t w = wi.load(std::memory_order_relaxed), r = ri.load(std::memory_order_acquire), room = b.size() - (w - r);
        n = std::min(n, room);
        for (size_t i = 0; i < n; i++) b[(w + i) & mask] = x[i];
        wi.store(w + n, std::memory_order_release);
        return n;
    }
    size_t pop(float *x, size_t n) {
        size_t r = ri.load(std::memory_order_relaxed), w = wi.load(std::memory_order_acquire);
        n = std::min(n, w - r);
        for (size_t i = 0; i < n; i++) x[i] = b[(r + i) & mask];
        ri.store(r + n, std::memory_order_release);
        return n;
    }
    void reset() { wi = 0; ri = 0; }
private:
    std::vector<float> b; size_t mask;
    std::atomic<size_t> wi{0}, ri{0};
};

struct RecResult { int64_t frames = 0, dropped = 0; bool failed = false; };

class Engine {
public:
    // 녹음한 소리의 앞머리: 이만큼 앞당겨야 반주와 맞는다 (스피커→마이크 왕복 + 리미터 지연)
    std::atomic<int64_t> latency{0};
    std::atomic<float> inGain{1.f}, inPeak{0.f}, clickVol{0.6f};
    std::atomic<bool> monitor{false}, metro{false};
    std::atomic<int> monTrack{-1};
    Mixer mixer;

    Engine() : ring(1 << 19) { worker = std::thread([this] { work(); }); }
    ~Engine() {
        quit = true; if (worker.joinable()) worker.join();
        delete current; delete pending.exchange(nullptr); collect();
    }

    void setState(const std::string &text) {
        std::lock_guard<std::mutex> g(ctl);
        builder.monId = monitor ? monTrack.load() : -1;
        auto s = builder.build(text);
        std::vector<Clip> pl;
        for (auto &t : s->tracks) for (auto &c : t.clips) pl.push_back(c);
        { std::lock_guard<std::mutex> p(pm); preload = std::move(pl); }
        endFrame = s->end;
        for (auto &t : s->tracks) keepRt[t.id] = t.rt;
        delete pending.exchange(s.release());
        collect();
        if (!running()) adopt();
    }
    std::vector<std::string> missing() { std::lock_guard<std::mutex> g(ctl); return builder.missing; }
    // 다른 곡을 열 때 이전 곡의 파일을 모두 놓는다. 소리 장치가 멈춘 상태에서만 부른다.
    void clearProject() {
        std::lock_guard<std::mutex> g(ctl);
        { std::lock_guard<std::mutex> p(pm); preload.clear(); }
        delete pending.exchange(nullptr); delete current; current = nullptr; collect();
        builder = Builder(); keepRt.clear(); endFrame = 0; pos = 0;
    }

    struct Play { int64_t from = 0, loopA = -1, loopB = -1, countIn = 0, stopAt = -1; bool rec = false; };
    void play(const Play &p) {
        std::lock_guard<std::mutex> g(ctl);
        // 듣던 중이면 먼저 부드럽게 멈춘다. 이펙트는 소리가 완전히 멈춘 뒤에만 새로 만든다
        if (playing && running()) { stop(); for (int i = 0; i < 200 && (playing || cmd.load() != CMD_NONE); i++) std::this_thread::sleep_for(std::chrono::milliseconds(2)); }
        bool still = playing && running();
        if (!still) for (auto &k : keepRt) { k.second->quiet = 1LL << 40; for (auto &n : k.second->nodes) n.second->reset(); }
        touch(p.from, SR);
        next = p;
        // 소리 장치가 켜지는 동안 화면이 옛 위치를 읽지 않게 먼저 적어 둔다
        pos = p.from; countRemain = p.countIn;
        cmd.store(CMD_PLAY, std::memory_order_release);
    }
    void stop() { cmd.store(CMD_STOP, std::memory_order_release); }
    bool isPlaying() const { return playing.load() || cmd.load() == CMD_PLAY; }
    bool isRecording() const { return recording.load(); }
    int64_t position() const { return pos.load(); }
    // 예비 박이 남은 프레임 수 (0이면 본 녹음 중)
    int64_t countLeft() const { return countRemain.load(); }

    bool startRec(const std::string &path, const Play &p) {
        std::unique_lock<std::mutex> g(wm);
        if (writer.isOpen()) return false;
        if (!writer.open(path, 1, 24)) return false;
        ring.reset(); dropped = 0; recPeaks.clear(); peakAcc = 0; peakN = 0; sinceCheck = 0;
        writing = true;
        g.unlock();
        Play q = p; q.rec = true;
        play(q);
        return true;
    }
    RecResult stopRec() {
        stop();
        for (int i = 0; i < 1500 && (recording || cmd.load() != CMD_NONE); i++) std::this_thread::sleep_for(std::chrono::milliseconds(2));
        // 소리 장치가 사라졌어도 그때까지의 녹음은 닫아서 남긴다
        recording = false;
        std::lock_guard<std::mutex> g(wm);
        drain();
        writing = false;
        writer.close();
        return {writer.frames, dropped.load(), writer.failed};
    }
    std::vector<uint8_t> takeRecPeaks(size_t from) {
        std::lock_guard<std::mutex> g(wm);
        if (from >= recPeaks.size()) return {};
        return {recPeaks.begin() + (long)from, recPeaks.end()};
    }

    // 왕복 지연 재기: 짧은 '삑' 소리를 네 번 내고 마이크로 다시 듣는다
    static constexpr int CAL_PERIOD = 24000, CAL_LEN = 4800, CAL_TIMES = 5;
    void startCalibrate() { calIn.assign((size_t)CAL_PERIOD * (CAL_TIMES + 1), 0.f); calPos = 0; calOn.store(true, std::memory_order_release); }
    bool calibrating() const { return calOn.load(); }
    void cancelCalibrate() { calOn = false; }
    // 왕복 지연(프레임)을 돌려준다. 믿을 수 없으면 -1
    int64_t finishCalibrate(float *score = nullptr) {
        std::vector<float> fold((size_t)CAL_PERIOD, 0.f);
        // 첫 번째 삑은 소리 장치가 켜지는 중일 수 있어 뺀다
        for (int k = 1; k <= CAL_TIMES; k++) for (int i = 0; i < CAL_PERIOD; i++) {
            size_t at = (size_t)k * CAL_PERIOD + (size_t)i;
            if (at < calIn.size()) fold[(size_t)i] += calIn[at];
        }
        std::vector<float> c((size_t)CAL_PERIOD);
        double sum = 0; float best = 0;
        for (int d = 0; d < CAL_PERIOD; d++) {
            float s = 0;
            for (int i = 0; i < CAL_LEN; i += 2) { int j = d + i; if (j >= CAL_PERIOD) j -= CAL_PERIOD; s += fold[(size_t)j] * chirp(i); }
            c[(size_t)d] = fabsf(s); sum += c[(size_t)d]; best = std::max(best, c[(size_t)d]);
        }
        float ratio = (float)(best / (sum / CAL_PERIOD + 1e-9));
        if (score) *score = ratio;
        if (ratio < 9 || best < 1e-4f) return -1;
        for (int d = 0; d < CAL_PERIOD; d++) if (c[(size_t)d] > best * 0.6f) {
            int at = d;
            for (int k = d; k < std::min(CAL_PERIOD, d + 12); k++) if (c[(size_t)k] > c[(size_t)at]) at = k;
            return at;
        }
        return -1;
    }

    // 소리 장치가 부르는 곳. in 은 마이크(모노, 없으면 nullptr), out 은 스테레오 번갈아 쓰기
    void process(const float *in, float *out, int n) {
        NoDenormals nd;
        busy.store(true, std::memory_order_relaxed);
        lastRun.store(now(), std::memory_order_relaxed);
        adopt();
        if (in) {
            float g = inGain.load(std::memory_order_relaxed), pk = 0;
            if ((int)inBuf.size() < n) inBuf.resize((size_t)n);
            for (int i = 0; i < n; i++) { inBuf[(size_t)i] = in[i] * g; pk = std::max(pk, fabsf(inBuf[(size_t)i])); }
            if (pk > inPeak.load(std::memory_order_relaxed)) inPeak.store(pk, std::memory_order_relaxed);
            size_t w = heardW.load(std::memory_order_relaxed);
            for (int i = 0; i < n; i++) heard[(w + (size_t)i) & (HEARD - 1)] = inBuf[(size_t)i];
            heardW.store(w + (size_t)n, std::memory_order_release);
        }
        if (calOn.load(std::memory_order_acquire)) { calibrateBlock(in, out, n); return; }
        int c = cmd.load(std::memory_order_acquire);
        if (c == CMD_PLAY) {
            tr = next; at = tr.from - tr.countIn; fade = 0; fadeTo = 1; stopping = false; fadedOut = false; recTail = 0;
            recording.store(tr.rec); playing.store(true);
            cmd.store(CMD_NONE, std::memory_order_release);
        } else if (c == CMD_STOP) {
            beginStop();
            cmd.store(CMD_NONE, std::memory_order_release);
        }
        for (int done = 0; done < n;) {
            int k = std::min(BLOCK, n - done);
            float l[BLOCK] = {0}, r[BLOCK] = {0};
            bool rolling = playing.load(std::memory_order_relaxed) && !fadedOut;
            if (rolling && current) {
                if (tr.loopB > tr.loopA && tr.loopA >= 0 && at < tr.loopB) k = (int)std::min<int64_t>(k, tr.loopB - at);
                if (at < tr.from) k = (int)std::min<int64_t>(k, tr.from - at);
                mixer.render(*current, at, l, r, k, at < tr.from);
                click(l, r, k);
                for (int i = 0; i < k; i++) {
                    fade += (fadeTo - fade) * (fadeTo > fade ? 0.02f : 0.008f);
                    l[i] *= fade; r[i] *= fade;
                }
                at += k;
                countRemain.store(std::max<int64_t>(0, tr.from - at), std::memory_order_relaxed);
                if (tr.loopB > tr.loopA && tr.loopA >= 0 && at == tr.loopB) at = tr.loopA;
                if (at >= tr.from) pos.store(at, std::memory_order_relaxed);
                if (!stopping && tr.stopAt >= 0 && at >= tr.stopAt) beginStop();
                if (stopping && fade < 0.001f) fadedOut = true;
            }
            if (recording.load(std::memory_order_relaxed)) {
                if (in) { size_t w = ring.push(&inBuf[(size_t)done], (size_t)k); if (w < (size_t)k) dropped += (int64_t)((size_t)k - w); }
                else { float z[BLOCK] = {0}; ring.push(z, (size_t)k); }
                if (stopping && (recTail -= k) <= 0) recording.store(false);
            }
            if (stopping && fadedOut && !recording.load(std::memory_order_relaxed)) { playing.store(false); stopping = false; }
            if (in && monitor.load(std::memory_order_relaxed) && current) hear(&inBuf[(size_t)done], l, r, k);
            for (int i = 0; i < k; i++) { out[2 * (done + i)] = l[i]; out[2 * (done + i) + 1] = r[i]; }
            done += k;
        }
        busy.store(false, std::memory_order_relaxed);
    }
    // 마이크로 들어온 가장 최근 소리 n 칸 (조율기)
    std::vector<float> recent(int n) {
        std::vector<float> v((size_t)n); size_t w = heardW.load(std::memory_order_acquire);
        for (int i = 0; i < n; i++) v[(size_t)i] = heard[(w - (size_t)n + (size_t)i) & (HEARD - 1)];
        return v;
    }
    float trackPeak(int id) {
        std::lock_guard<std::mutex> g(ctl);
        auto it = keepRt.find(id);
        return it == keepRt.end() ? 0.f : it->second->peak.exchange(0.f);
    }
    int64_t songEnd() const { return endFrame.load(); }
    // 소리 장치가 끊겼을 때: 재생 상태를 정리한다
    void deviceLost() { cmd = CMD_NONE; playing = false; recording = false; calOn = false; }

private:
    enum { CMD_NONE, CMD_PLAY, CMD_STOP };
    static int64_t now() { return std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now().time_since_epoch()).count(); }
    bool running() const { return now() - lastRun.load() < 300; }
    static inline float chirp(int i) {
        double t = i / (double)SR;
        return (float)(sin(2 * M_PI * (700 * t + (5200 - 700) / (2 * 0.1) * t * t)) * sin(M_PI * i / CAL_LEN));
    }
    void adopt() {
        Snapshot *s = pending.exchange(nullptr, std::memory_order_acq_rel);
        if (!s) return;
        if (current) {
            Snapshot *old = current;
            old->next = retired.load(std::memory_order_relaxed);
            while (!retired.compare_exchange_weak(old->next, old, std::memory_order_release)) {}
        }
        current = s;
    }
    void collect() {
        Snapshot *s = retired.exchange(nullptr, std::memory_order_acquire);
        while (s) { Snapshot *n = s->next; delete s; s = n; }
    }
    void beginStop() {
        if (!playing.load() || stopping) return;
        stopping = true; fadeTo = 0; recTail = latency.load() + 2400;
        if (at < tr.from) fade = 0;
    }
    void click(float *l, float *r, int k) {
        bool count = at < tr.from + Master::LOOK && tr.countIn > 0;
        if (!count && !metro.load(std::memory_order_relaxed)) return;
        double bf = 60.0 * SR / current->bpm;
        float v = clickVol.load(std::memory_order_relaxed);
        for (int i = 0; i < k; i++) {
            // 음악은 리미터를 지나며 조금 늦게 나오므로 박자 소리도 같은 만큼 늦춘다
            int64_t t = at + i - Master::LOOK;
            if (t >= tr.from && !metro.load(std::memory_order_relaxed)) break;
            if (t < tr.from - tr.countIn) continue;
            double b = floor((double)t / bf + 1e-9), s = (double)t - b * bf;
            if (s > 2400) continue;
            int64_t bi = (int64_t)b;
            bool one = ((bi % current->beats) + current->beats) % current->beats == 0;
            float x = (float)(sin(2 * M_PI * (one ? 1760 : 1175) * s / SR) * exp(-s / 330) * std::min(1.0, s / 24)) * v;
            l[i] += x; r[i] += x;
        }
    }
    void hear(const float *in, float *l, float *r, int k) {
        float a[BLOCK], b[BLOCK];
        for (int i = 0; i < k; i++) a[i] = b[i] = in[i];
        int id = monTrack.load(std::memory_order_relaxed);
        float v = 1;
        if (current->monId == id) { v = current->monVol; runChain(current->mon, current->monMix, monMix, a, b, k); }
        for (int i = 0; i < k; i++) {
            l[i] = std::max(-0.95f, std::min(0.95f, l[i] + a[i] * v));
            r[i] = std::max(-0.95f, std::min(0.95f, r[i] + b[i] * v));
        }
    }
    void calibrateBlock(const float *in, float *out, int n) {
        int total = CAL_PERIOD * (CAL_TIMES + 1);
        for (int i = 0; i < n; i++) {
            float x = 0;
            if (calPos < total) {
                int k = calPos % CAL_PERIOD;
                if (k < CAL_LEN && calPos < CAL_PERIOD * (CAL_TIMES + 1)) x = chirp(k) * 0.55f;
                if (in) calIn[(size_t)calPos] = in[i];
                calPos++;
            }
            out[2 * i] = out[2 * i + 1] = x;
        }
        if (calPos >= total) calOn.store(false, std::memory_order_release);
    }
    void drain() {
        float t[4096]; size_t k;
        while ((k = ring.pop(t, 4096)) > 0) {
            writer.write(t, (int64_t)k);
            for (size_t i = 0; i < k; i++) {
                peakAcc = std::max(peakAcc, fabsf(t[i]));
                if (++peakN == SR / 100) { recPeaks.push_back((uint8_t)std::min(255.f, sqrtf(peakAcc) * 255.f)); peakAcc = 0; peakN = 0; }
            }
            sinceCheck += (int64_t)k;
        }
        if (sinceCheck >= SR) { writer.checkpoint(); sinceCheck = 0; }
    }
    void touch(int64_t from, int64_t n) {
        std::lock_guard<std::mutex> p(pm);
        for (auto &c : preload) {
            int64_t a = std::max(from, c.start), b = std::min(from + n, c.start + c.len);
            if (a < b) c.w->prefetch(c.off + a - c.start, b - a);
        }
    }
    void work() {
        int k = 0;
        while (!quit) {
            { std::lock_guard<std::mutex> g(wm); if (writing) drain(); }
            if (++k % 10 == 0 && playing) touch(pos.load(), SR * 4);
            std::this_thread::sleep_for(std::chrono::milliseconds(15));
        }
    }

    Builder builder;
    std::map<int, std::shared_ptr<TrackRt>> keepRt;
    std::mutex ctl, pm, wm;
    std::vector<Clip> preload;
    std::atomic<Snapshot *> pending{nullptr}, retired{nullptr};
    Snapshot *current = nullptr;
    std::atomic<int> cmd{CMD_NONE};
    Play next, tr;
    std::atomic<bool> playing{false}, recording{false}, calOn{false}, busy{false}, quit{false};
    std::atomic<int64_t> pos{0}, countRemain{0}, endFrame{0}, lastRun{-100000}, dropped{0};
    int64_t at = 0, recTail = 0;
    float fade = 0, fadeTo = 1;
    bool stopping = false, fadedOut = false;
    std::vector<float> inBuf = std::vector<float>(8192), calIn;
    int calPos = 0;
    float monMix = 1;
    static constexpr size_t HEARD = 16384;
    std::vector<float> heard = std::vector<float>(HEARD, 0.f);
    std::atomic<size_t> heardW{0};
    Ring ring;
    WavWriter writer;
    bool writing = false;
    std::vector<uint8_t> recPeaks;
    float peakAcc = 0; int peakN = 0; int64_t sinceCheck = 0;
    std::thread worker;
};
}
