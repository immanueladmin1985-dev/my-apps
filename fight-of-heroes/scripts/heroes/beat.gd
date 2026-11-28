class_name Beat
## 음유시인의 패시브 "박자". HeroData.beat_interval 초마다 박자가 온다.
## 박자는 경기 시계로 센다. 와이파이 대전에서는 방장과 참가자가 같은 경기 시간(BattleManager.elapsed)을 쓰므로
## 참가자 화면의 박자 표시와 방장의 판정이 맞는다.


## 와이파이 대전의 경기 시계 (NetSync 가 전투를 시작할 때 BattleManager 를 넣는다)
static var match_clock: Object = null


static func clock() -> float:
	if match_clock != null and is_instance_valid(match_clock) and Net.is_online():
		return match_clock.elapsed
	return Unit.now()


static func has_beat(u) -> bool:
	return u != null and is_instance_valid(u) and u is Hero and u.data != null and u.data.beat_interval > 0.0


## 가장 가까운 박자까지의 시간 (초, 박자 뒤면 +, 앞이면 -)
static func offset(u) -> float:
	if not has_beat(u):
		return INF
	var i: float = u.data.beat_interval
	var p := fposmod(clock(), i)
	return p if p <= i * 0.5 else p - i


## 지금이 완벽한 박자인지. margin 만큼 판정을 좁힌다 (AI 가 여유 있게 맞추도록).
static func on_beat(u, margin := 0.0) -> bool:
	return has_beat(u) and absf(offset(u)) <= u.data.beat_window - margin


## 박자 번호 (같은 박자에 두 번 하지 않도록)
static func index(u) -> int:
	if not has_beat(u):
		return -1
	return int(roundf(clock() / u.data.beat_interval))


## 그림용: 박자 순간 1, 멀어질수록 0
static func pulse(u) -> float:
	if not has_beat(u):
		return 0.0
	return clampf(1.0 - absf(offset(u)) / maxf(0.05, u.data.beat_window * 1.5), 0.0, 1.0)
