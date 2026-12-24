#pragma once
#include <string>
#include "audioeffectx.h"
// 이름으로 만든다. 없으면 nullptr
AudioEffectX *makeAirwindows(const std::string &name);
