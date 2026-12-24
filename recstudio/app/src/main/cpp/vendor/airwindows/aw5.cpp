// Airwindows (Chris Johnson, MIT) 두 번째 묶음. 원본 파일은 고치지 않고 이름만 따로 묶어 함께 쓴다.
#include "audioeffectx.h"
#include "aw.h"
namespace aw_kGuitarHall2 {
#include "kGuitarHall2.cpp"
#include "kGuitarHall2Proc.cpp"
}
#undef __Gain_H
namespace aw_VerbTiny {
#include "VerbTiny.cpp"
#include "VerbTinyProc.cpp"
}
#undef __Gain_H
namespace aw_Verbity2 {
#include "Verbity2.cpp"
#include "Verbity2Proc.cpp"
}
#undef __Gain_H
namespace aw_Echojam {
#include "Echojam.cpp"
#include "EchojamProc.cpp"
}
#undef __Gain_H
namespace aw_Weight {
#include "Weight.cpp"
#include "WeightProc.cpp"
}
#undef __Gain_H
namespace aw_YLowpass {
#include "YLowpass.cpp"
#include "YLowpassProc.cpp"
}
#undef __Gain_H
namespace aw_Logical4 {
#include "Logical4.cpp"
#include "Logical4Proc.cpp"
}
#undef __Gain_H
namespace aw_GalacticVibe {
#include "GalacticVibe.cpp"
#include "GalacticVibeProc.cpp"
}
#undef __Gain_H
namespace aw_Srsly3 {
#include "Srsly3.cpp"
#include "Srsly3Proc.cpp"
}
#undef __Gain_H
namespace aw_IronOxide5 {
#include "IronOxide5.cpp"
#include "IronOxide5Proc.cpp"
}
#undef __Gain_H
namespace aw_Pockey2 {
#include "Pockey2.cpp"
#include "Pockey2Proc.cpp"
}
#undef __Gain_H
AudioEffectX *makeAirwindows5(const std::string &n) {
    if (n == "kGuitarHall2") return new aw_kGuitarHall2::kGuitarHall2(nullptr);
    if (n == "VerbTiny") return new aw_VerbTiny::VerbTiny(nullptr);
    if (n == "Verbity2") return new aw_Verbity2::Verbity2(nullptr);
    if (n == "Echojam") return new aw_Echojam::Echojam(nullptr);
    if (n == "Weight") return new aw_Weight::Weight(nullptr);
    if (n == "YLowpass") return new aw_YLowpass::YLowpass(nullptr);
    if (n == "Logical4") return new aw_Logical4::Logical4(nullptr);
    if (n == "GalacticVibe") return new aw_GalacticVibe::GalacticVibe(nullptr);
    if (n == "Srsly3") return new aw_Srsly3::Srsly3(nullptr);
    if (n == "IronOxide5") return new aw_IronOxide5::IronOxide5(nullptr);
    if (n == "Pockey2") return new aw_Pockey2::Pockey2(nullptr);
    return nullptr;
}
