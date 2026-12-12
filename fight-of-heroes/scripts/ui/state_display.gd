class_name StateDisplay
extends Control
## 내 영웅의 "지금 상태"를 눈에 띄게 보여 준다.
## - 상태 표시줄: HP 막대 위에 지금 걸린 상태(노래·앙코르·용 변신·받아치기·바위 피부·시간 역행·강화·기절 등)를 색 칸으로, 남은 시간과 함께.
## - 바뀜 알림: 상태가 새로 켜지면(노래 바꾸기·변신·자세 등) 화면 가운데 아래에 큰 색 글자로 무엇이 됐는지 알린다.
## - 박자 막대 (음유시인처럼 박자가 있는 영웅): 스킬 버튼 위에, 표시가 가운데 과녁으로 들어오는 막대. 완벽한 박자 구간이면 금빛으로 "지금!".

const FONT := preload("res://assets/fonts/NotoSansKR-SemiBold-subset.ttf")

## 새로 켜지면 크게 알리는 상태와 설명 (내 영웅에게 걸렸을 때만)
const ANNOUNCE := {
	"song_march": "주변 아군 이동 속도가 빨라집니다",
	"song_requiem": "주변 아군의 체력이 회복됩니다",
	"song_war": "주변 아군 공격 속도가 빨라집니다",
	"encore": "지금 부르는 노래가 3배로 세지고, 주변 적이 느려집니다",
	"dragon_form": "용으로 변신했습니다. Q·W·E 가 용의 스킬로 바뀝니다",
	"parry": "받아치기 자세: 다음 공격을 막고 반격합니다",
	"stone_skin": "받는 피해를 3초에 걸쳐 나눠 받습니다",
	"rewind_guard": "쓰러질 피해를 한 번 3초 전으로 되돌립니다",
	"ki_charge": "공격력·주문력·공격 속도가 오릅니다",
	"ribbon_link": "리본으로 연결되어 공격력·주문력·공격 속도가 오릅니다",
	"stealth": "은신했습니다. 공격하거나 스킬을 쓰면 풀립니다",
	"monk_guard": "철벽 자세: 받는 피해가 줄어듭니다",
	"overdrive": "과부하: 포탑이 더 빠르게 쏩니다",
	"frost_armor": "얼음 갑옷을 둘렀습니다",
	"silence": "침묵: 잠시 스킬을 쓸 수 없습니다",
	"stun": "기절했습니다",
	"freeze": "얼어붙었습니다",
	"taunt": "도발당해 그 적만 공격합니다",
}
## 해로운 상태 (빨간 테두리)
const BAD_KINDS := [Enums.StatusKind.STUN, Enums.StatusKind.SLOW, Enums.StatusKind.DOT, Enums.StatusKind.TAUNT, Enums.StatusKind.SILENCE]
const BAD_IDS := ["assassin_mark", "hunted", "time_crack", "holy_brand", "reaper_mark", "deep_tether", "curse", "encore_slow", "time_slow"]

var hero: Hero = null
var meter: Control  # 박자 막대 (스킬 버튼 위)
var _known: Dictionary = {}
var _ann_text := ""
var _ann_sub := ""
var _ann_color := Color.WHITE
var _ann_left := 0.0
var _perfect_left := 0.0


func setup(h: Hero) -> void:
	hero = h
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	if h != null:
		for id in h.status.active.keys():
			_known[id] = true
		EventBus.skill_cast.connect(_on_cast)


func _exit_tree() -> void:
	if EventBus.skill_cast.is_connected(_on_cast):
		EventBus.skill_cast.disconnect(_on_cast)


func _on_cast(caster, _slot, _s) -> void:
	if caster == hero and Beat.has_beat(hero) and Beat.on_beat(hero):
		_perfect_left = 0.9


## 보여 줄 상태 목록: [{data, remaining}] (중복·내부용은 뺀다)
func entries() -> Array:
	var out: Array = []
	if hero == null or not is_instance_valid(hero):
		return out
	var act: Dictionary = hero.status.active
	for id in act.keys():
		var e: Dictionary = act[id]
		var d: StatusEffectData = e.data
		if d == null or d.display_name == "":
			continue
		# 음유시인 자신에게는 노래(원래 상태)만 보이고, 노래가 주는 강화(_buff)는 뺀다
		if id.ends_with("_buff") and act.has(id.trim_suffix("_buff")):
			continue
		out.append({"id": id, "data": d, "remaining": float(e.remaining)})
	# 노래·변신 같은 "자세" 를 앞에, 해로운 상태를 뒤에
	out.sort_custom(func(a, b): return _rank(a) < _rank(b))
	return out


func _rank(e: Dictionary) -> int:
	if ANNOUNCE.has(e.id) and not _is_bad(e):
		return 0
	return 2 if _is_bad(e) else 1


func _is_bad(e: Dictionary) -> bool:
	return BAD_KINDS.has(e.data.kind) or BAD_IDS.has(e.id)


func _process(delta: float) -> void:
	if hero == null or not is_instance_valid(hero):
		return
	# 새로 켜진 상태 알림
	var now: Dictionary = {}
	for id in hero.status.active.keys():
		now[id] = true
		if not _known.has(id) and ANNOUNCE.has(id):
			var d: StatusEffectData = hero.status.active[id].data
			_ann_text = ("♪ " if id.begins_with("song_") else "") + d.display_name
			_ann_sub = ANNOUNCE[id]
			_ann_color = d.color if d.color != Color.WHITE else Color(1, 0.9, 0.5)
			_ann_left = 2.2
	_known = now
	_ann_left = maxf(0.0, _ann_left - delta)
	_perfect_left = maxf(0.0, _perfect_left - delta)
	queue_redraw()
	if meter != null:
		meter.visible = Beat.has_beat(hero) and not hero.is_dead
		meter.queue_redraw()


func _draw() -> void:
	if hero == null or not is_instance_valid(hero):
		return
	_draw_chips()
	_draw_announce()


## 상태 칸: 아래 가운데(HP 막대 위)에 가로로
func _draw_chips() -> void:
	var list := entries()
	if list.is_empty():
		return
	var n := mini(list.size(), 6)
	var w := 112.0
	var h := 32.0
	var gap := 6.0
	var total := n * w + (n - 1) * gap
	var x0 := (size.x - total) * 0.5
	var y0 := size.y - h
	for i in n:
		var e: Dictionary = list[i]
		var d: StatusEffectData = e.data
		var bad := _is_bad(e)
		var r := Rect2(x0 + i * (w + gap), y0, w, h)
		var col: Color = d.color if d.color != Color.WHITE else Color(0.85, 0.85, 0.9)
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(col.darkened(0.55), 0.88)
		sb.border_color = Color(1, 0.3, 0.25) if bad else Color(col.lightened(0.2), 0.95)
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(9)
		draw_style_box(sb, r)
		var name: String = ("♪ " if String(e.id).begins_with("song_") else "") + d.display_name
		var fs := 15
		draw_string(FONT, r.position + Vector2(8, h * 0.5 + fs * 0.36), name, HORIZONTAL_ALIGNMENT_LEFT, w - 40, fs, Color.WHITE)
		# 남은 시간 (계속되는 상태는 표시 없음)
		var left: float = e.remaining
		if left < 900.0:
			var c := r.position + Vector2(w - 16, h * 0.5)
			draw_circle(c, 11.0, Color(0, 0, 0, 0.5))
			var t := "%d" % ceili(left) if left >= 1.0 else "%.1f" % left
			var tw := FONT.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x
			draw_string(FONT, c + Vector2(-tw * 0.5, 4), t, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color(1, 0.95, 0.7))


## 바뀜 알림: 상태 칸 위에 큰 글자
func _draw_announce() -> void:
	if _ann_left <= 0.0:
		return
	var a := clampf(_ann_left / 0.4, 0.0, 1.0)
	var pop := 1.0 + maxf(0.0, _ann_left - 1.9) * 0.6
	var fs := int(30 * pop)
	var y := size.y - 70.0
	var tw := FONT.get_string_size(_ann_text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
	var p := Vector2((size.x - tw) * 0.5, y)
	draw_string_outline(FONT, p, _ann_text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, 8, Color(0, 0, 0, 0.85 * a))
	draw_string(FONT, p, _ann_text, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, Color(_ann_color.lightened(0.25), a))
	var sw := FONT.get_string_size(_ann_sub, HORIZONTAL_ALIGNMENT_LEFT, -1, 17).x
	var sp := Vector2((size.x - sw) * 0.5, y + 26)
	draw_string_outline(FONT, sp, _ann_sub, HORIZONTAL_ALIGNMENT_LEFT, -1, 17, 5, Color(0, 0, 0, 0.8 * a))
	draw_string(FONT, sp, _ann_sub, HORIZONTAL_ALIGNMENT_LEFT, -1, 17, Color(1, 1, 1, a))


## 박자 막대 그리기 (meter 컨트롤의 draw 에 연결)
func draw_meter(c: Control) -> void:
	if hero == null or not Beat.has_beat(hero):
		return
	var sz := c.size
	var mid := sz.x * 0.5
	var on := Beat.on_beat(hero)
	var perfect := _perfect_left > 0.0
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.08, 0.06, 0.14, 0.82)
	sb.border_color = Color(1, 0.85, 0.3, 0.95) if on else Color(1, 1, 1, 0.35)
	sb.set_border_width_all(3 if on else 2)
	sb.set_corner_radius_all(12)
	c.draw_style_box(sb, Rect2(Vector2(0, 16), Vector2(sz.x, sz.y - 16)))
	var cy := 16.0 + (sz.y - 16.0) * 0.5
	# 가운데 과녁: 완벽한 박자 구간 폭
	var span := sz.x * 0.42  # 반 박자가 차지하는 길이
	var win: float = hero.data.beat_window / maxf(0.05, hero.data.beat_interval * 0.5) * span
	c.draw_rect(Rect2(mid - win, cy - 12, win * 2.0, 24), Color(1, 0.85, 0.3, 0.55 if on else 0.22))
	c.draw_line(Vector2(mid, cy - 15), Vector2(mid, cy + 15), Color(1, 0.95, 0.6), 3.0)
	# 양쪽에서 가운데로 들어오는 표시 (다음 박자까지 남은 시간)
	var off := Beat.offset(hero)  # 박자 뒤 +, 앞 -
	var d := absf(off) / maxf(0.05, hero.data.beat_interval * 0.5) * span
	var song: StatusEffectData = SongEffect.current_status(hero)
	var mc: Color = song.color if song != null else Color(0.85, 0.7, 1)
	for sgn in [-1.0, 1.0]:
		var px: float = mid + sgn * d
		c.draw_circle(Vector2(px, cy), 9.0, Color(0, 0, 0, 0.6))
		c.draw_circle(Vector2(px, cy), 7.0, mc.lightened(0.2))
	# 아래 도움말: 무엇을 하면 되는지
	var hint := "점이 가운데 금색 칸에 들어올 때 스킬을 쓰면 40% 강해집니다"
	var hw := FONT.get_string_size(hint, HORIZONTAL_ALIGNMENT_LEFT, -1, 12).x
	c.draw_string_outline(FONT, Vector2(mid - hw * 0.5, sz.y + 14), hint, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, 4, Color(0, 0, 0, 0.85))
	c.draw_string(FONT, Vector2(mid - hw * 0.5, sz.y + 14), hint, HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color(1, 1, 1, 0.75))
	# 위 글자: 지금! / 완벽한 박자!
	var label := "완벽한 박자!" if perfect else ("지금!" if on else "박자")
	var lc := Color(1, 0.9, 0.35) if (on or perfect) else Color(1, 1, 1, 0.6)
	var fs := 18 if (on or perfect) else 14
	var tw := FONT.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, fs).x
	c.draw_string_outline(FONT, Vector2(mid - tw * 0.5, 14), label, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, 5, Color(0, 0, 0, 0.85))
	c.draw_string(FONT, Vector2(mid - tw * 0.5, 14), label, HORIZONTAL_ALIGNMENT_LEFT, -1, fs, lc)
