// WAV 읽기(메모리 매핑)와 쓰기. 녹음 중 앱이 꺼져도 헤더만 고치면 살릴 수 있게 앞에서부터 이어 쓴다.
#pragma once
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <cmath>
#include <string>
#include <vector>
#include <algorithm>
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>

namespace rs {
constexpr int SR = 48000;

inline uint32_t rd32(const uint8_t *p) { return p[0] | p[1] << 8 | p[2] << 16 | (uint32_t)p[3] << 24; }
inline uint16_t rd16(const uint8_t *p) { return (uint16_t)(p[0] | p[1] << 8); }

class WavMap {
public:
    int ch = 0, rate = 0, bits = 0;
    bool isFloat = false;
    int64_t frames = 0;

    ~WavMap() { close(); }
    void close() {
        if (base) munmap((void *)base, size);
        base = nullptr; frames = 0;
    }
    bool open(const std::string &path) {
        close();
        int fd = ::open(path.c_str(), O_RDONLY);
        if (fd < 0) return false;
        struct stat st {};
        if (fstat(fd, &st) || st.st_size < 44) { ::close(fd); return false; }
        size = (size_t)st.st_size;
        void *m = mmap(nullptr, size, PROT_READ, MAP_SHARED, fd, 0);
        ::close(fd);
        if (m == MAP_FAILED) return false;
        base = (const uint8_t *)m;
        if (memcmp(base, "RIFF", 4) || memcmp(base + 8, "WAVE", 4)) { close(); return false; }
        size_t at = 12;
        while (at + 8 <= size) {
            uint32_t len = rd32(base + at + 4);
            const uint8_t *b = base + at + 8;
            if (!memcmp(base + at, "fmt ", 4) && at + 24 <= size) {
                int fmt = rd16(b);
                ch = rd16(b + 2); rate = (int)rd32(b + 4); bits = rd16(b + 14);
                if (fmt == 0xFFFE && len >= 26 && at + 34 <= size) fmt = rd16(b + 24);
                isFloat = fmt == 3;
                if (fmt != 1 && fmt != 3) { close(); return false; }
            } else if (!memcmp(base + at, "data", 4)) {
                if (!ch || !bits) { close(); return false; }
                size_t avail = size - (at + 8);
                size_t n = len == 0 || len > avail ? avail : len;
                data = b;
                stride = ch * bits / 8;
                if (stride <= 0) { close(); return false; }
                frames = (int64_t)(n / stride);
                return true;
            }
            at += 8 + (size_t)len + (len & 1);
        }
        close();
        return false;
    }
    bool ok() const { return base != nullptr; }
    inline float at(int64_t f, int c) const {
        const uint8_t *p = data + f * stride + (c < ch ? c : 0) * (bits / 8);
        switch (bits) {
            case 16: return (int16_t)rd16(p) * (1.f / 32768.f);
            case 24: return (float)((int32_t)((uint32_t)p[0] << 8 | (uint32_t)p[1] << 16 | (uint32_t)p[2] << 24) >> 8) * (1.f / 8388608.f);
            case 32: {
                if (isFloat) { float v; memcpy(&v, p, 4); return std::isfinite(v) ? v : 0.f; }
                return (float)((int32_t)rd32(p) / 2147483648.0);
            }
            case 8: return ((int)p[0] - 128) / 128.f;
        }
        return 0;
    }
    // 재생 전에 디스크에서 미리 읽어 둔다 (소리 스레드가 디스크를 기다리지 않게)
    void prefetch(int64_t from, int64_t n) const {
        if (!base) return;
        from = std::max<int64_t>(0, from);
        int64_t to = std::min(frames, from + n);
        volatile uint8_t sink = 0;
        for (int64_t b = from * stride; b < to * stride; b += 4096) sink = data[b];
        (void)sink;
    }
private:
    const uint8_t *base = nullptr, *data = nullptr;
    size_t size = 0;
    int64_t stride = 0;
};

class WavWriter {
public:
    int64_t frames = 0;
    ~WavWriter() { close(); }
    bool open(const std::string &path, int channels, int bitDepth, int rate = SR) {
        close();
        f = fopen(path.c_str(), "wb");
        if (!f) return false;
        ch = channels; bits = bitDepth; frames = 0; failed = false;
        uint8_t h[44];
        header(h, channels, bitDepth, rate, 0);
        if (fwrite(h, 1, 44, f) != 44) failed = true;
        return !failed;
    }
    bool write(const float *x, int64_t n) {
        if (!f) return false;
        size_t bytes = (size_t)(n * ch * bits / 8);
        if (buf.size() < bytes) buf.resize(bytes);
        uint8_t *p = buf.data();
        for (int64_t i = 0; i < n * ch; i++) {
            if (bits == 32) { memcpy(p, &x[i], 4); p += 4; continue; }
            float v = std::max(-1.f, std::min(1.f, x[i]));
            if (bits == 16) {
                int s = (int)lrintf(v * 32767.f);
                p[0] = (uint8_t)s; p[1] = (uint8_t)(s >> 8); p += 2;
            } else {
                int s = (int)lrint((double)v * 8388607.0);
                p[0] = (uint8_t)s; p[1] = (uint8_t)(s >> 8); p[2] = (uint8_t)(s >> 16); p += 3;
            }
        }
        if (fwrite(buf.data(), 1, bytes, f) != bytes) { failed = true; return false; }
        frames += n;
        return true;
    }
    // 길이를 헤더에 적고 디스크로 내보낸다. 녹음 중에도 가끔 부른다.
    void checkpoint() {
        if (!f) return;
        uint32_t bytes = (uint32_t)std::min<int64_t>(frames * ch * bits / 8, 0xFFFFFF00LL);
        long at = ftell(f);
        uint8_t b[4];
        put32(b, bytes + 36); fseek(f, 4, SEEK_SET); fwrite(b, 1, 4, f);
        put32(b, bytes); fseek(f, 40, SEEK_SET); fwrite(b, 1, 4, f);
        fseek(f, at, SEEK_SET);
        fflush(f);
    }
    void close() {
        if (!f) return;
        checkpoint();
        if (fclose(f)) failed = true;
        f = nullptr;
    }
    bool isOpen() const { return f != nullptr; }
    bool failed = false;

    // 앱이 갑자기 꺼져 헤더에 길이가 덜 적힌 녹음을 고친다. 남은 길이(프레임)를 돌려준다.
    static int64_t repair(const std::string &path) {
        FILE *g = fopen(path.c_str(), "r+b");
        if (!g) return -1;
        uint8_t h[44];
        if (fread(h, 1, 44, g) != 44 || memcmp(h, "RIFF", 4) || memcmp(h + 36, "data", 4)) { fclose(g); return -1; }
        int stride = rd16(h + 32);
        fseeko(g, 0, SEEK_END);
        int64_t n = stride > 0 ? ((int64_t)ftello(g) - 44) / stride : 0;
        uint8_t b[4];
        put32(b, (uint32_t)(n * stride + 36)); fseek(g, 4, SEEK_SET); fwrite(b, 1, 4, g);
        put32(b, (uint32_t)(n * stride)); fseek(g, 40, SEEK_SET); fwrite(b, 1, 4, g);
        fclose(g);
        return n;
    }
private:
    static void put32(uint8_t *p, uint32_t v) { for (int i = 0; i < 4; i++) p[i] = (uint8_t)(v >> (8 * i)); }
    static void header(uint8_t *h, int ch, int bits, int rate, uint32_t bytes) {
        memcpy(h, "RIFF", 4); put32(h + 4, bytes + 36); memcpy(h + 8, "WAVEfmt ", 8); put32(h + 16, 16);
        h[20] = bits == 32 ? 3 : 1; h[21] = 0; h[22] = (uint8_t)ch; h[23] = 0;
        put32(h + 24, (uint32_t)rate); put32(h + 28, (uint32_t)(rate * ch * bits / 8));
        h[32] = (uint8_t)(ch * bits / 8); h[33] = 0; h[34] = (uint8_t)bits; h[35] = 0;
        memcpy(h + 36, "data", 4); put32(h + 40, bytes);
    }
    FILE *f = nullptr;
    int ch = 1, bits = 24;
    std::vector<uint8_t> buf;
};
}
