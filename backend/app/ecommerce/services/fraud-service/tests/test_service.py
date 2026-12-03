import asyncio
from datetime import UTC, datetime

import pytest

from app.domain.rules import Decision, History, PaymentMethod, Transaction, Velocity
from app.ports import StoredAssessment
from app.service import FraudService, Invalid, normalize_block_value

NOW = datetime(2026, 12, 3, 12, 0, tzinfo=UTC)


class FakeStore:
    """Store trong bộ nhớ, ghi lại các lần lưu để kiểm tra không tạo review trùng."""

    def __init__(self, blocked_values=None, review_status="PENDING"):
        self.saved = []
        self.blocked_values = blocked_values or {}
        self.review_status = review_status

    async def blocked(self, values):
        return [k for k, v in values.items() if self.blocked_values.get(k) == v]

    async def history(self, customer_id, address_fp, now):
        return History()

    async def save_assessment(self, id, tx, a, signals):
        self.saved.append((id, tx, a))

    async def get_assessment(self, id_or_checkout):
        for aid, tx, a in reversed(self.saved):
            if id_or_checkout in (aid, tx.checkout_id):
                return StoredAssessment(
                    aid,
                    tx.checkout_id,
                    tx.customer_id,
                    None,
                    tx.amount,
                    tx.currency,
                    a.score,
                    a.decision.value,
                    [{"code": h.code, "points": h.points, "detail": h.detail} for h in a.hits],
                    self.review_status if a.decision == Decision.REVIEW else None,
                    None,
                    None,
                    NOW,
                )
        return None


class FakeVelocity:
    def __init__(self, velocity: Velocity):
        self.velocity = velocity
        self.calls = 0

    async def record_and_count(self, tx, now):
        self.calls += 1
        return self.velocity


def tx(checkout_id="co-1", **kw) -> Transaction:
    return Transaction(
        checkout_id=checkout_id,
        customer_id="u1",
        amount=10_000,
        currency="USD",
        payment_method=PaymentMethod.CARD,
        **kw,
    )


def service(store, velocity: Velocity | None = None) -> FraudService:
    return FraudService(store, FakeVelocity(velocity or Velocity()), clock=lambda: NOW)


# Ba thẻ khác nhau trong 24h (CARD_TESTING 35) + 6 checkout/giờ (VELOCITY_CUSTOMER 25) = 60 → REVIEW.
REVIEW_VELOCITY = Velocity(customer_checkouts_1h=6, customer_cards_24h=3)


def test_goi_lai_cung_checkout_dang_cho_duyet_khong_tao_review_trung():
    store = FakeStore()
    svc = service(store, REVIEW_VELOCITY)

    first_id, first = asyncio.run(svc.assess(tx()))
    again_id, again = asyncio.run(svc.assess(tx()))

    assert first.decision == Decision.REVIEW
    assert (again_id, again.decision, again.score) == (first_id, first.decision, first.score)
    assert len(store.saved) == 1


def test_checkout_da_duyet_xong_thi_cham_lai():
    store = FakeStore(review_status="APPROVED")
    svc = service(store, REVIEW_VELOCITY)

    asyncio.run(svc.assess(tx()))
    asyncio.run(svc.assess(tx()))

    assert len(store.saved) == 2


def test_so_dien_thoai_viet_khac_nhau_van_khop_danh_sach_chan():
    store = FakeStore(blocked_values={"PHONE": normalize_block_value("PHONE", "+1 (555) 010-0100")})

    _, a = asyncio.run(service(store).assess(tx(phone="+15550100100")))

    assert a.decision == Decision.REJECT
    assert a.reasons == ["BLOCKLIST"]


@pytest.mark.parametrize(
    ("kind", "raw", "expected"),
    [
        ("PHONE", " +84 (90) 123-4567 ", "+84901234567"),
        ("PHONE", "090.123.4567", "0901234567"),
        ("IP", "2001:DB8:0:0::1", "2001:db8::1"),
        ("IP", " 10.0.0.1 ", "10.0.0.1"),
        ("EMAIL", " A@B.com ", "a@b.com"),
        ("CUSTOMER", " U1 ", "U1"),
    ],
)
def test_chuan_hoa_gia_tri_chan(kind, raw, expected):
    assert normalize_block_value(kind, raw) == expected


def test_go_chan_kieu_khong_hop_le_bao_loi():
    with pytest.raises(Invalid):
        asyncio.run(service(FakeStore()).unblock("EMIAL", "a@b.com"))
