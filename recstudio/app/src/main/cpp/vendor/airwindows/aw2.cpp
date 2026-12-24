// Airwindows (Chris Johnson, MIT) 두 번째 묶음. 원본 파일은 고치지 않고 이름만 따로 묶어 함께 쓴다.
#include "audioeffectx.h"
#include "aw.h"
namespace aw_kCathedral5 {
#include "kCathedral5.cpp"
#include "kCathedral5Proc.cpp"
}
#undef __Gain_H
namespace aw_kStation {
#include "kStation.cpp"
#include "kStationProc.cpp"
}
#undef __Gain_H
namespace aw_kPlate140 {
#include "kPlate140.cpp"
#include "kPlate140Proc.cpp"
}
#undef __Gain_H
namespace aw_Infinity2 {
#include "Infinity2.cpp"
#include "Infinity2Proc.cpp"
}
#undef __Gain_H
namespace aw_Doublelay {
#include "Doublelay.cpp"
#include "DoublelayProc.cpp"
}
#undef __Gain_H
namespace aw_Cabs2 {
#include "Cabs2.cpp"
#include "Cabs2Proc.cpp"
}
#undef __Gain_H
namespace aw_SurgeTide {
#include "SurgeTide.cpp"
#include "SurgeTideProc.cpp"
}
#undef __Gain_H
namespace aw_Melt {
#include "Melt.cpp"
#include "MeltProc.cpp"
}
#undef __Gain_H
namespace aw_ChimeyGuitar2 {
#include "ChimeyGuitar2.cpp"
#include "ChimeyGuitar2Proc.cpp"
}
#undef __Gain_H
namespace aw_Mackity {
#include "Mackity.cpp"
#include "MackityProc.cpp"
}
#undef __Gain_H
namespace aw_BitGlitter {
#include "BitGlitter.cpp"
#include "BitGlitterProc.cpp"
}
#undef __Gain_H
AudioEffectX *makeAirwindows2(const std::string &n) {
    if (n == "kCathedral5") return new aw_kCathedral5::kCathedral5(nullptr);
    if (n == "kStation") return new aw_kStation::kStation(nullptr);
    if (n == "kPlate140") return new aw_kPlate140::kPlate140(nullptr);
    if (n == "Infinity2") return new aw_Infinity2::Infinity2(nullptr);
    if (n == "Doublelay") return new aw_Doublelay::Doublelay(nullptr);
    if (n == "Cabs2") return new aw_Cabs2::Cabs2(nullptr);
    if (n == "SurgeTide") return new aw_SurgeTide::SurgeTide(nullptr);
    if (n == "Melt") return new aw_Melt::Melt(nullptr);
    if (n == "ChimeyGuitar2") return new aw_ChimeyGuitar2::ChimeyGuitar2(nullptr);
    if (n == "Mackity") return new aw_Mackity::Mackity(nullptr);
    if (n == "BitGlitter") return new aw_BitGlitter::BitGlitter(nullptr);
    return nullptr;
}
