// Airwindows (Chris Johnson, MIT) 두 번째 묶음. 원본 파일은 고치지 않고 이름만 따로 묶어 함께 쓴다.
#include "audioeffectx.h"
#include "aw.h"
namespace aw_kWoodRoom {
#include "kWoodRoom.cpp"
#include "kWoodRoomProc.cpp"
}
#undef __Gain_H
namespace aw_kAlienSpaceship {
#include "kAlienSpaceship.cpp"
#include "kAlienSpaceshipProc.cpp"
}
#undef __Gain_H
namespace aw_CreamCoat {
#include "CreamCoat.cpp"
#include "CreamCoatProc.cpp"
}
#undef __Gain_H
namespace aw_PitchDelay {
#include "PitchDelay.cpp"
#include "PitchDelayProc.cpp"
}
#undef __Gain_H
namespace aw_Isolator3 {
#include "Isolator3.cpp"
#include "Isolator3Proc.cpp"
}
#undef __Gain_H
namespace aw_WoodenBox {
#include "WoodenBox.cpp"
#include "WoodenBoxProc.cpp"
}
#undef __Gain_H
namespace aw_Pop2 {
#include "Pop2.cpp"
#include "Pop2Proc.cpp"
}
#undef __Gain_H
namespace aw_Flutter2 {
#include "Flutter2.cpp"
#include "Flutter2Proc.cpp"
}
#undef __Gain_H
namespace aw_BassAmp {
#include "BassAmp.cpp"
#include "BassAmpProc.cpp"
}
#undef __Gain_H
namespace aw_Channel9 {
#include "Channel9.cpp"
#include "Channel9Proc.cpp"
}
#undef __Gain_H
namespace aw_GlitchShifter {
#include "GlitchShifter.cpp"
#include "GlitchShifterProc.cpp"
}
#undef __Gain_H
AudioEffectX *makeAirwindows4(const std::string &n) {
    if (n == "kWoodRoom") return new aw_kWoodRoom::kWoodRoom(nullptr);
    if (n == "kAlienSpaceship") return new aw_kAlienSpaceship::kAlienSpaceship(nullptr);
    if (n == "CreamCoat") return new aw_CreamCoat::CreamCoat(nullptr);
    if (n == "PitchDelay") return new aw_PitchDelay::PitchDelay(nullptr);
    if (n == "Isolator3") return new aw_Isolator3::Isolator3(nullptr);
    if (n == "WoodenBox") return new aw_WoodenBox::WoodenBox(nullptr);
    if (n == "Pop2") return new aw_Pop2::Pop2(nullptr);
    if (n == "Flutter2") return new aw_Flutter2::Flutter2(nullptr);
    if (n == "BassAmp") return new aw_BassAmp::BassAmp(nullptr);
    if (n == "Channel9") return new aw_Channel9::Channel9(nullptr);
    if (n == "GlitchShifter") return new aw_GlitchShifter::GlitchShifter(nullptr);
    return nullptr;
}
