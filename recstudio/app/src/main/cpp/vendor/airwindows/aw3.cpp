// Airwindows (Chris Johnson, MIT) 두 번째 묶음. 원본 파일은 고치지 않고 이름만 따로 묶어 함께 쓴다.
#include "audioeffectx.h"
#include "aw.h"
namespace aw_kCosmos {
#include "kCosmos.cpp"
#include "kCosmosProc.cpp"
}
#undef __Gain_H
namespace aw_kCyberCity {
#include "kCyberCity.cpp"
#include "kCyberCityProc.cpp"
}
#undef __Gain_H
namespace aw_Chamber2 {
#include "Chamber2.cpp"
#include "Chamber2Proc.cpp"
}
#undef __Gain_H
namespace aw_PurestEcho {
#include "PurestEcho.cpp"
#include "PurestEchoProc.cpp"
}
#undef __Gain_H
namespace aw_Parametric {
#include "Parametric.cpp"
#include "ParametricProc.cpp"
}
#undef __Gain_H
namespace aw_VariMu {
#include "VariMu.cpp"
#include "VariMuProc.cpp"
}
#undef __Gain_H
namespace aw_SoftGate {
#include "SoftGate.cpp"
#include "SoftGateProc.cpp"
}
#undef __Gain_H
namespace aw_ChorusEnsemble {
#include "ChorusEnsemble.cpp"
#include "ChorusEnsembleProc.cpp"
}
#undef __Gain_H
namespace aw_GrindAmp {
#include "GrindAmp.cpp"
#include "GrindAmpProc.cpp"
}
#undef __Gain_H
namespace aw_HardVacuum {
#include "HardVacuum.cpp"
#include "HardVacuumProc.cpp"
}
#undef __Gain_H
namespace aw_RingModulator {
#include "RingModulator.cpp"
#include "RingModulatorProc.cpp"
}
#undef __Gain_H
AudioEffectX *makeAirwindows3(const std::string &n) {
    if (n == "kCosmos") return new aw_kCosmos::kCosmos(nullptr);
    if (n == "kCyberCity") return new aw_kCyberCity::kCyberCity(nullptr);
    if (n == "Chamber2") return new aw_Chamber2::Chamber2(nullptr);
    if (n == "PurestEcho") return new aw_PurestEcho::PurestEcho(nullptr);
    if (n == "Parametric") return new aw_Parametric::Parametric(nullptr);
    if (n == "VariMu") return new aw_VariMu::VariMu(nullptr);
    if (n == "SoftGate") return new aw_SoftGate::SoftGate(nullptr);
    if (n == "ChorusEnsemble") return new aw_ChorusEnsemble::ChorusEnsemble(nullptr);
    if (n == "GrindAmp") return new aw_GrindAmp::GrindAmp(nullptr);
    if (n == "HardVacuum") return new aw_HardVacuum::HardVacuum(nullptr);
    if (n == "RingModulator") return new aw_RingModulator::RingModulator(nullptr);
    return nullptr;
}
