// 시간이 걸리는 처리: 잡음 줄이기, 음정 보정, 속도·키, 표본율 바꾸기, 완성곡 저장
#pragma once
#include <atomic>
#include <complex>
#include <functional>
#include <string>
#include <vector>
#include "engine.h"

namespace rs {
struct Progress { std::atomic<float> done{0}; std::atomic<bool> cancel{false}; };

bool resampleTo48k(const std::string &in, const std::string &out, Progress &pg);
// mode 0: 잔잔한 잡음(노래·악기), 1: 말소리 전용
bool denoise(const std::string &in, const std::string &out, int mode, float amount, Progress &pg);
struct TuneOpt { int key = 0; int scale = 0; float amount = 1; bool robot = false; };
bool tune(const std::string &in, const std::string &out, const TuneOpt &o, Progress &pg);
// speed 1.25 = 25% 빠르게, semis = 키(반음)
bool stretch(const std::string &in, const std::string &out, int64_t from, int64_t len, float speed, float semis, bool keepVoice, Progress &pg);
// 음과 음 사이의 숨소리를 줄인다. 음이 시작하고 끝나는 언저리는 건드리지 않는다
bool breath(const std::string &in, const std::string &out, float amount, Progress &pg);
// 구간을 거꾸로 뒤집는다
bool reverse(const std::string &in, const std::string &out, int64_t from, int64_t len, Progress &pg);
// 구간에서 가장 큰 값 (1 = 가장 큰 소리)
float topLevel(const std::string &in, int64_t from, int64_t len);
std::vector<uint8_t> peaks(const std::string &in);
// lufs: 0 이 아니면 완성된 소리의 크기를 그 값에 맞춘다 (유튜브는 -14)
struct RenderOpt { std::string format = "wav16", title; int kbps = 256; int only = -1; int64_t from = 0, to = -1; float lufs = 0; };
bool renderMix(const std::string &state, const std::string &out, const RenderOpt &o, Progress &pg, std::string &err);
double detectPitch(const float *x, int window);
// 트랙 하나의 크기(LUFS). 소리가 없으면 -99
float loudness(const std::string &state, int only);
// 전주와 절이 바뀌는 때(초). bounds 는 1절 처음, 2절 처음, …, 마지막 절 끝. 못 찾으면 비어 있다
struct Verses { double start = 0, end = 0, score = 0; std::vector<double> bounds; };
Verses findVerses(const std::string &in, Progress &pg);
bool drums(const std::string &out, const std::string &pattern, int kit, double bpm, int beats, int bars, float swing, Progress &pg);
}
