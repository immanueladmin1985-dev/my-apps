// Airwindows (Chris Johnson, MIT). 원본 파일은 고치지 않고 이름만 따로 묶어 함께 쓴다.
#include "audioeffectx.h"
#include "aw.h"
#pragma GCC diagnostic ignored "-Wall"
namespace aw_Air4 {
#include "Air4.cpp"
#include "Air4Proc.cpp"
}
#undef __Gain_H
namespace aw_ButterComp2 {
#include "ButterComp2.cpp"
#include "ButterComp2Proc.cpp"
}
#undef __Gain_H
namespace aw_Pressure5 {
#include "Pressure5.cpp"
#include "Pressure5Proc.cpp"
}
#undef __Gain_H
namespace aw_Tube2 {
#include "Tube2.cpp"
#include "Tube2Proc.cpp"
}
#undef __Gain_H
namespace aw_ToTape8 {
#include "ToTape8.cpp"
#include "ToTape8Proc.cpp"
}
#undef __Gain_H
namespace aw_FireAmp {
#include "FireAmp.cpp"
#include "FireAmpProc.cpp"
}
#undef __Gain_H
namespace aw_Density2 {
#include "Density2.cpp"
#include "Density2Proc.cpp"
}
#undef __Gain_H
namespace aw_StereoEnsemble {
#include "StereoEnsemble.cpp"
#include "StereoEnsembleProc.cpp"
}
#undef __Gain_H
namespace aw_TapeDelay2 {
#include "TapeDelay2.cpp"
#include "TapeDelay2Proc.cpp"
}
#undef __Gain_H
namespace aw_kPlateA {
#include "kPlateA.cpp"
#include "kPlateAProc.cpp"
}
#undef __Gain_H
namespace aw_Galactic3 {
#include "Galactic3.cpp"
#include "Galactic3Proc.cpp"
}
#undef __Gain_H
namespace aw_Distance2 {
#include "Distance2.cpp"
#include "Distance2Proc.cpp"
}
#undef __Gain_H
namespace aw_Podcast {
#include "Podcast.cpp"
#include "PodcastProc.cpp"
}
#undef __Gain_H
AudioEffectX *makeAirwindows2(const std::string &), *makeAirwindows3(const std::string &), *makeAirwindows4(const std::string &), *makeAirwindows5(const std::string &);
AudioEffectX *makeAirwindows(const std::string &n) {
    if (n == "Air4") return new aw_Air4::Air4(nullptr);
    if (n == "ButterComp2") return new aw_ButterComp2::ButterComp2(nullptr);
    if (n == "Pressure5") return new aw_Pressure5::Pressure5(nullptr);
    if (n == "Tube2") return new aw_Tube2::Tube2(nullptr);
    if (n == "ToTape8") return new aw_ToTape8::ToTape8(nullptr);
    if (n == "FireAmp") return new aw_FireAmp::FireAmp(nullptr);
    if (n == "Density2") return new aw_Density2::Density2(nullptr);
    if (n == "StereoEnsemble") return new aw_StereoEnsemble::StereoEnsemble(nullptr);
    if (n == "TapeDelay2") return new aw_TapeDelay2::TapeDelay2(nullptr);
    if (n == "kPlateA") return new aw_kPlateA::kPlateA(nullptr);
    if (n == "Galactic3") return new aw_Galactic3::Galactic3(nullptr);
    if (n == "Distance2") return new aw_Distance2::Distance2(nullptr);
    if (n == "Podcast") return new aw_Podcast::Podcast(nullptr);
    for (auto f : {makeAirwindows2, makeAirwindows3, makeAirwindows4, makeAirwindows5}) if (AudioEffectX *e = f(n)) return e;
    return nullptr;
}
