// 폰의 스피커·마이크(Oboe)와 소리 엔진을 잇는다.
// 재생 콜백 하나에서 마이크도 같이 읽어, 녹음과 반주의 간격이 늘 일정하게 한다.
#pragma once
#include <algorithm>
#include <atomic>
#include <chrono>
#include <memory>
#include <mutex>
#include <string>
#include <thread>
#include <vector>
#include <oboe/Oboe.h>
#include "core/engine.h"

namespace rs {
class Device : public oboe::AudioStreamDataCallback, public oboe::AudioStreamErrorCallback {
public:
    explicit Device(Engine &e) : eng(e) { mic.resize(8192); }
    std::atomic<bool> lost{false};
    std::atomic<int> underruns{0}, shortReads{0};

    // 비어 있으면 성공, 아니면 까닭
    std::string open(bool withInput, int preset, int device, bool safe) {
        std::lock_guard<std::mutex> g(m);
        if (out && !lost && hasIn == withInput && usedSafe == safe && (!withInput || (usedPreset == preset && usedDevice == device))) return "";
        // 폰에 따라 가장 빠른 길이 막혀 있을 때가 있다. 막히면 한 단계씩 무난한 길로 바꿔 다시 연다
        std::string first, e;
        for (int way = std::max(safe ? 2 : 0, good); way < 4; way++) {
            e = way < blocked ? "out:test" : tryOpen(withInput, preset, way == 3 ? 0 : device, way);
            if (e.empty()) { good = way; hasIn = withInput; usedPreset = preset; usedDevice = device; usedSafe = safe; return ""; }
            closeLocked(); if (first.empty()) first = e;
            std::this_thread::sleep_for(std::chrono::milliseconds(60));
        }
        good = 0;
        return first;
    }
    // 시험용: 앞의 몇 단계를 막아, 다음 길로 넘어가는지 본다
    void block(int n) { std::lock_guard<std::mutex> g(m); closeLocked(); blocked = n; good = 0; }

private:
    // 0: 혼자 쓰는 가장 빠른 길, 1: 함께 쓰는 빠른 길, 2: 보통 길, 3: 옛 방식
    std::string tryOpen(bool withInput, int preset, int device, int way) {
        closeLocked();
        lost = false; underruns = 0; shortReads = 0;
        oboe::AudioStreamBuilder b;
        const bool safe = way > 1;
        const auto perf = safe ? oboe::PerformanceMode::None : oboe::PerformanceMode::LowLatency;
        const auto share = way > 0 ? oboe::SharingMode::Shared : oboe::SharingMode::Exclusive;
        const auto api = way == 3 ? oboe::AudioApi::OpenSLES : oboe::AudioApi::Unspecified;
        b.setAudioApi(api);
        b.setDirection(oboe::Direction::Output)->setPerformanceMode(perf)
            ->setSharingMode(share)->setFormat(oboe::AudioFormat::Float)->setFormatConversionAllowed(true)
            ->setChannelCount(2)->setChannelConversionAllowed(true)->setSampleRate(SR)
            ->setSampleRateConversionQuality(oboe::SampleRateConversionQuality::Medium)
            ->setUsage(oboe::Usage::Media)->setContentType(oboe::ContentType::Music)
            ->setDataCallback(this)->setErrorCallback(this);
        oboe::Result r = b.openStream(out);
        if (r != oboe::Result::OK) { out.reset(); return std::string("out:") + oboe::convertToText(r); }
        if (withInput) {
            oboe::AudioStreamBuilder i;
            i.setAudioApi(api); if (device > 0) i.setDeviceId(device);
            i.setDirection(oboe::Direction::Input)->setPerformanceMode(perf)
                ->setSharingMode(share)->setFormat(oboe::AudioFormat::Float)->setFormatConversionAllowed(true)
                ->setChannelCount(1)->setChannelConversionAllowed(true)->setSampleRate(SR)
                ->setSampleRateConversionQuality(oboe::SampleRateConversionQuality::Medium)
                ->setBufferCapacityInFrames(out->getFramesPerBurst() * 32)
                ->setInputPreset(preset == 1 ? oboe::InputPreset::Unprocessed : preset == 2 ? oboe::InputPreset::VoicePerformance : oboe::InputPreset::VoiceRecognition);
            r = i.openStream(in);
            if (r != oboe::Result::OK) { in.reset(); closeLocked(); return std::string("in:") + oboe::convertToText(r); }
        }
        out->setBufferSizeInFrames(out->getFramesPerBurst() * (safe ? 4 : 2));
        waited = 0; drain = withInput ? 20 : 0; cushion = withInput ? 1 : 0; discard = withInput ? 20 : 0; xr = 0; tick = 0;
        // 들어오는 쪽을 먼저 켜야 첫 소리를 놓치지 않는다
        if (in && (r = in->requestStart()) != oboe::Result::OK) { closeLocked(); return std::string("in:") + oboe::convertToText(r); }
        if ((r = out->requestStart()) != oboe::Result::OK) { closeLocked(); return std::string("out:") + oboe::convertToText(r); }
        return "";
    }
public:
    void close() { std::lock_guard<std::mutex> g(m); closeLocked(); }
    bool isOpen() { std::lock_guard<std::mutex> g(m); return out != nullptr && !lost; }
    // 폰이 알려 주는 값으로 어림한 왕복 지연(프레임). 모르면 -1
    int64_t estimate() {
        std::lock_guard<std::mutex> g(m);
        if (!out || !in) return -1;
        auto a = out->calculateLatencyMillis(); auto b = in->calculateLatencyMillis();
        if (!a || !b) return -1;
        double ms = a.value() + b.value();
        return ms > 0 && ms < 800 ? (int64_t)(ms * SR / 1000) : -1;
    }
    std::string info() {
        std::lock_guard<std::mutex> g(m);
        if (!out) return "closed";
        char s[320];
        snprintf(s, sizeof s, "out %s %dHz burst %d buf %d %s | in %s %dHz burst %d %s | xrun %d short %d", oboe::convertToText(out->getAudioApi()), out->getSampleRate(),
                 out->getFramesPerBurst(), out->getBufferSizeInFrames(), oboe::convertToText(out->getSharingMode()), in ? oboe::convertToText(in->getAudioApi()) : "-",
                 in ? in->getSampleRate() : 0, in ? in->getFramesPerBurst() : 0, in ? oboe::convertToText(in->getSharingMode()) : "-", underruns.load(), shortReads.load());
        return s;
    }

    oboe::DataCallbackResult onAudioReady(oboe::AudioStream *s, void *data, int32_t n) override {
        auto *o = static_cast<float *>(data);
        if (n > (int32_t)mic.size()) { memset(o, 0, sizeof(float) * 2 * (size_t)n); return oboe::DataCallbackResult::Continue; }
        if (++tick % 64 == 0) {
            auto x = s->getXRunCount();
            if (x && x.value() > xr) {
                underruns += x.value() - xr; xr = x.value();
                // 소리가 끊기면 여유를 한 칸 늘린다 (녹음 중에는 간격이 달라지므로 그대로 둔다)
                if (!eng.isRecording() && !eng.calibrating()) s->setBufferSizeInFrames(std::min(s->getBufferSizeInFrames() + s->getFramesPerBurst(), s->getFramesPerBurst() * 8));
            }
        }
        if (!in) { eng.process(nullptr, o, n); return oboe::DataCallbackResult::Continue; }
        if (drain > 0) {
            // 켜지는 동안 쌓인 옛 소리를 모두 비운다
            int32_t got, total = 0;
            do { auto r = in->read(mic.data(), n, 0); got = r ? r.value() : 0; total += got; } while (got > 0);
            // 마이크가 아무것도 주지 않아도 재생은 되도록 기다림에 끝을 둔다
            if (total > 0 || ++waited > 100) drain--;
            memset(o, 0, sizeof(float) * 2 * (size_t)n);
            return oboe::DataCallbackResult::Continue;
        }
        if (cushion > 0) { cushion--; memset(o, 0, sizeof(float) * 2 * (size_t)n); return oboe::DataCallbackResult::Continue; }
        auto r = in->read(mic.data(), n, 0);
        int32_t got = r ? r.value() : 0;
        if (got < n) { memset(mic.data() + got, 0, sizeof(float) * (size_t)(n - got)); if (!discard) shortReads++; }
        if (discard > 0) { discard--; memset(o, 0, sizeof(float) * 2 * (size_t)n); return oboe::DataCallbackResult::Continue; }
        eng.process(mic.data(), o, n);
        return oboe::DataCallbackResult::Continue;
    }
    void onErrorAfterClose(oboe::AudioStream *, oboe::Result) override { lost = true; eng.deviceLost(); }

private:
    int good = 0, blocked = 0;
    void closeLocked() {
        if (out) { out->stop(); out->close(); }
        if (in) { in->stop(); in->close(); }
        out.reset(); in.reset(); hasIn = false;
    }
    Engine &eng;
    std::mutex m;
    std::shared_ptr<oboe::AudioStream> out, in;
    std::vector<float> mic;
    bool hasIn = false;
    bool usedSafe = false;
    int usedDevice = 0, usedPreset = 0, waited = 0, drain = 0, cushion = 0, discard = 0, xr = 0;
    unsigned tick = 0;
};
}
