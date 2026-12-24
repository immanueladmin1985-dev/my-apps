// Airwindows 이펙트가 기대하는 최소한의 껍데기. 플러그인 규격(VST SDK)은 쓰지 않는다.
#pragma once
#define __audioeffect__
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <math.h>
#include <set>
#include <string>
#include <algorithm>
typedef int32_t VstInt32;
typedef void *audioMasterCallback;
enum VstPlugCategory { kPlugCategEffect = 1 };
enum { kVstMaxProgNameLen = 24, kVstMaxParamStrLen = 24, kVstMaxVendorStrLen = 64, kVstMaxProductStrLen = 64 };
inline void vst_strncpy(char *d, const char *s, size_t n) { strncpy(d, s, n); d[n] = 0; }
class AudioEffect {
public:
    virtual ~AudioEffect() {}
};
class AudioEffectX : public AudioEffect {
public:
    AudioEffectX(audioMasterCallback, VstInt32, VstInt32 params) : count(params) {}
    int count;
    virtual void processReplacing(float **, float **, VstInt32) {}
    virtual void processDoubleReplacing(double **, double **, VstInt32) {}
    virtual void setParameter(VstInt32, float) {}
    float getSampleRate() { return 48000.f; }
    void setNumInputs(int) {} void setNumOutputs(int) {} void setUniqueID(unsigned long) {}
    void canProcessReplacing() {} void canDoubleReplacing() {} void programsAreChunks(bool) {}
    void int2string(int v, char *t, int n) { snprintf(t, (size_t)n, "%d", v); }
    void dB2string(float v, char *t, int n) { snprintf(t, (size_t)n, "%f", v > 0 ? 20 * log10((double)v) : -99.0); }
    void float2string(float v, char *t, int n) { snprintf(t, (size_t)n, "%f", (double)v); }
};
