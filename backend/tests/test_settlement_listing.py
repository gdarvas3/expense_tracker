"""API tests for listing the settlements recorded in a group."""

from api_client import ExpenseApi


def payment(payer_id: int, payee_id: int, amount: str) -> dict[str, object]:
    """Build the request body of a payment."""
    return {"payer_id": payer_id, "payee_id": payee_id, "amount": amount}


def parties_and_amount(settlement: dict[str, object]) -> tuple[object, object, object]:
    """Reduce a payment to (payer, payee, amount) for comparison."""
    return settlement["payer_id"], settlement["payee_id"], settlement["amount"]


def test_recorded_settlements_are_listed_in_recording_order(api: ExpenseApi) -> None:
    a, b, c = api.create_users("A", "B", "C").values()
    group_id = api.create_group(admin_id=a, member_ids=[b, c])
    api.record_settlement(group_id, b, payment(b, a, "40.00"))
    api.record_settlement(group_id, c, payment(c, b, "12.5"))

    settlements = api.list_settlements(group_id, a)

    assert [parties_and_amount(settlement) for settlement in settlements] == [
        (b, a, "40.00"),
        (c, b, "12.50"),
    ]


def test_group_without_settlements_lists_nothing(api: ExpenseApi) -> None:
    a, b = api.create_users("A", "B").values()
    group_id = api.create_group(admin_id=a, member_ids=[b])

    assert api.list_settlements(group_id, a) == []


def test_settlements_of_another_group_are_not_listed(api: ExpenseApi) -> None:
    a, b = api.create_users("A", "B").values()
    paying_group_id = api.create_group(admin_id=a, member_ids=[b])
    other_group_id = api.create_group(admin_id=a, member_ids=[b])
    api.record_settlement(paying_group_id, b, payment(b, a, "40.00"))

    assert len(api.list_settlements(paying_group_id, a)) == 1
    assert api.list_settlements(other_group_id, a) == []
