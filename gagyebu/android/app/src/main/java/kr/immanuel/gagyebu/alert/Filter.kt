package kr.immanuel.gagyebu.alert

/** 카드 알림만 고르고, 카드번호와 이름을 지운다. 안드로이드와 무관해서 컴퓨터에서 시험한다(FilterTest). */
object Filter {
    const val KAKAO = "com.kakao.talk"
    const val KBPAY = "com.kbcard.cxh.appcard"
    val APPS = setOf("com.samsung.android.messaging", "com.google.android.apps.messaging", "com.android.mms", KAKAO, KBPAY)

    private val SECRET = Regex("인증\\s*(번호|코드)|비밀\\s*번호|보안\\s*코드|OTP", RegexOption.IGNORE_CASE)
    private val KIND = Regex("승인|취소|자동결제")
    private val PAID = Regex("승인|취소|결제|이용|사용")
    private val AD = Regex("\\(광고\\)|\\[광고]")
    private val MONEY = Regex("\\d\\s*(원|USD|달러)|\\$\\s*\\d")
    private val CARD = Regex("삼성|KB|국민|우리", RegexOption.IGNORE_CASE)
    private val CARD_ROOM = Regex("카드|KB국민")

    fun pass(app: String, title: String, text: String): Boolean {
        if (app !in APPS) return false
        val t = "$title\n$text"
        // KB Pay 는 실제 알림 글을 아직 몰라 넓게 받고, 광고와 인증번호만 뺀다. 서버가 읽지 못하면 폰에 남겨 둔다
        if (app == KBPAY) return !SECRET.containsMatchIn(t) && !AD.containsMatchIn(t) && PAID.containsMatchIn(t) && MONEY.containsMatchIn(t)
        if (SECRET.containsMatchIn(t) || !KIND.containsMatchIn(t) || !MONEY.containsMatchIn(t) || !CARD.containsMatchIn(t)) return false
        return app != KAKAO || CARD_ROOM.containsMatchIn(title)
    }

    /** 어느 카드인지 제목으로 아는 서버에, KB Pay 앱에서 온 것임을 알려 준다 */
    fun titleOf(app: String, title: String) = if (app == KBPAY && !Regex("KB|국민", RegexOption.IGNORE_CASE).containsMatchIn(title)) "KB Pay $title".trim() else title

    private val LONG_CARD = Regex("\\d{4}[- ]?[\\d*xX]{4}[- ]?[\\d*xX]{4}[- ]?[\\d*]{1,7}")
    private val DASHED = Regex("\\d{2,6}(?:-\\d{1,7}){1,4}")
    private val LONG = Regex("\\d{10,}")
    private val LAST4 = Regex("((?:카드|국민|KB|삼성|우리|비씨|BC)[\\s\\]\\[()]*)\\d[\\d*]{3}(?![\\d,]|\\s?원)")
    private val PAREN4 = Regex("\\((\\d[\\d*]{3})\\)")
    private val NAME = Regex("[가-힣]\\*[가-힣]{0,2}(?=님|\\s|$)")

    /** backup/Alert.gs 의 mask_ 와 같은 모양으로 지운다. 서버에서 한 번 더 지운다. */
    fun mask(s: String): String = s
        .replace(LONG_CARD) { if (it.value.count { c -> c.isDigit() || c == '*' || c == 'x' || c == 'X' } >= 13) "[번호 지움]" else it.value }
        .replace(DASHED) { if (it.value.count(Char::isDigit) >= 10) "[번호 지움]" else it.value }
        .replace(LONG, "[번호 지움]")
        .replace(LAST4, "$1####").replace(PAREN4, "(####)").replace(NAME, "이름").trim()

    /** 서버가 읽는 모양. 줄바꿈과 따옴표를 바꾸지 않고 그대로 담는다. */
    fun packet(key: String, app: String, at: Long, title: String, text: String) =
        "K:$key\nA:$app\nW:$at\nT:${title.replace('\n', ' ').take(80)}\n-----\n${text.take(2000)}\n-----\n"

    fun okUrl(u: String, debug: Boolean) = Regex("https://script\\.google\\.com/(?:a/macros/[\\w.-]+|macros)/s/[\\w-]{20,120}/exec").matches(u) || (debug && u.startsWith("http://10.0.2.2:"))
    fun okKey(k: String) = Regex("[\\w-]{40,80}").matches(k)
}
