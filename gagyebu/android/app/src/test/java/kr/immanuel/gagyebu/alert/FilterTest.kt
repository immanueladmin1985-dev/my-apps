package kr.immanuel.gagyebu.alert

import org.junit.Assert.*
import org.junit.Test

/** 지어낸 알림으로만 시험한다. */
class FilterTest {
    private val sms = "com.samsung.android.messaging"
    private val ok = "[Web발신]\n[삼성카드]\n삼성1234승인 홍*동\n5,000원 일시불\n01/02 10:00 시험가게"

    @Test fun 카드_알림만() {
        assertTrue(Filter.pass(sms, "15888900", ok)); assertTrue(Filter.pass(Filter.KAKAO, "삼성카드", ok)); assertTrue(Filter.pass(sms, "", "[KB]1234 취소 홍*동님 9,900원"))
        assertFalse(Filter.pass("com.other", "삼성카드", ok)); assertFalse(Filter.pass(Filter.KAKAO, "친구", "우리 카드 승인 5,000원 됐어?"))
        assertFalse(Filter.pass(sms, "", "[삼성카드] 인증번호 123456 50,000원 승인")); assertFalse(Filter.pass(sms, "", "[KB국민카드] 인증 코드 [1234] 승인 1원")); assertFalse(Filter.pass(sms, "엄마", "저녁 먹었니")); assertFalse(Filter.pass(sms, "", "택배 배송 완료 3,000원"))
    }

    @Test fun KB_Pay_앱() {
        val kb = Filter.KBPAY
        assertTrue(Filter.pass(kb, "KB Pay", "시험가게에서 9,900원 결제")); assertTrue(Filter.pass(kb, "", "승인 9,900원 시험가게")); assertFalse(Filter.pass(kb, "KB Pay", "(광고) 5,000원 할인 이용하세요")); assertFalse(Filter.pass(kb, "KB Pay", "인증번호 [123456] 5,000원 결제")); assertFalse(Filter.pass(kb, "KB Pay", "포인트가 쌓였어요"))
        assertEquals("KB Pay 결제 알림", Filter.titleOf(kb, "결제 알림")); assertEquals("KB국민카드", Filter.titleOf(kb, "KB국민카드")); assertEquals("삼성카드", Filter.titleOf(Filter.KAKAO, "삼성카드"))
    }

    @Test fun 번호와_이름_지우기() {
        val m = Filter.mask(ok); assertFalse(m.contains("1234")); assertFalse(m.contains("홍")); assertTrue(m.contains("삼성####승인 이름")); assertTrue(m.contains("5,000원")); assertTrue(m.contains("01/02 10:00 시험가게"))
        assertEquals("KB국민카드(####) 승인", Filter.mask("KB국민카드(1234) 승인")); assertEquals("[번호 지움] 출금", Filter.mask("110-123-456789 출금")); assertEquals("[번호 지움]", Filter.mask("1234-5678-9012-3456")); assertEquals("삼성 5000원", Filter.mask("삼성 5000원"))
        assertEquals(m, Filter.mask(m))
    }

    @Test fun 주소와_열쇠() {
        val s = "https://script.google.com/macros/s/" + "A".repeat(40)
        assertTrue(Filter.okUrl("$s/exec", false)); assertFalse(Filter.okUrl("https://evil.example/macros/s/aaaaaaaaaaaaaaaaaaaaaaaa/exec", false)); assertFalse(Filter.okUrl("$s/exec?x=1", false)); assertFalse(Filter.okUrl("http://10.0.2.2:8123/x", false))
        assertTrue(Filter.okKey("a".repeat(43))); assertFalse(Filter.okKey("짧음"))
    }
}
