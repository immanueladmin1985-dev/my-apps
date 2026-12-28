class_name Tether
extends Node2D
## 사슬 (TetherEffect 가 만든다). 대상이 주인에게서 max_distance 보다 멀어지면 주인 쪽으로 끌어당긴다.
## 끌어당기기는 방장만 하고, 참가자 화면은 사슬만 그린다.

var owner_unit = null
var target = null
var max_distance := 300.0
var life := 4.0
var status_id := ""
var _age := 0.0


func setup(o, t, dist: float, seconds: float, sid: String) -> void:
	owner_unit = o
	target = t
	max_distance = dist
	life = seconds
	status_id = sid
	add_to_group("tethers")
	PixelSkill.hold(t, "chainhold", seconds, func(): return is_instance_valid(self) and not is_queued_for_deletion())


## 시험·AI 용: unit 에게 이어진 사슬
static func of(tree: SceneTree, unit) -> Tether:
	for n in tree.get_nodes_in_group("tethers"):
		if n.target == unit and not n.is_queued_for_deletion():
			return n
	return null


func _alive() -> bool:
	for u in [owner_unit, target]:
		if u == null or not is_instance_valid(u) or u.is_dead:
			return false
	if status_id != "" and not target.status.has(status_id):
		# 참가자 화면은 상태 목록이 조금 늦게 오므로 처음 잠깐은 기다린다.
		return Net.is_client() and _age < 0.5
	return true


func _physics_process(delta: float) -> void:
	_age += delta
	if _age >= life or not _alive():
		queue_free()
		return
	queue_redraw()
	if Net.is_client():
		return
	var off: Vector2 = target.global_position - owner_unit.global_position
	var over := off.length() - max_distance
	if over > 0.5:
		# 사슬 길이를 넘었다: 넘은 만큼 주인 쪽으로 끌어온다 (벽은 넘지 않는다).
		target.move_and_collide(-off.normalized() * over)


func _draw() -> void:
	if not _alive():
		return
	var a: Vector2 = to_local(owner_unit.global_position)
	var b: Vector2 = to_local(target.global_position)
	var len := a.distance_to(b)
	var tight := clampf(len / max_distance, 0.0, 1.0)
	if PixelFx.enabled():
		PixelSkill.links(self, a + Vector2(0, -12), b, pow(tight, 3.0))
		return
	var c := SkillFx.colors("tide")
	var col: Color = c.a.lerp(Color(1, 0.35, 0.3), tight * tight)
	draw_line(a, b, Color(0.08, 0.1, 0.12, 0.7), 8.0)
	var dir := (b - a) / maxf(1.0, len)
	var n := int(len / 16.0)
	for i in n:
		var p := a + dir * (i * 16.0 + 8.0)
		if i % 2 == 0:
			draw_circle(p, 5.0, col)
		else:
			draw_line(p - dir * 6.0, p + dir * 6.0, col.darkened(0.2), 4.0)
	draw_arc(b, 26.0, 0, TAU, 24, Color(col, 0.8), 3.0)
