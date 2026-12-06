"""Settlements, balances and the simplified settlement plan of a group."""

from fastapi import APIRouter, status

from app.dependencies import DbSession, GroupMember
from app.models import Settlement
from app.schemas.balance import BalanceRead, TransferRead
from app.schemas.settlement import SettlementCreate, SettlementRead
from app.services import settlement_service
from app.services.balance_service import calculate_balances
from app.services.settlement import Transfer

router = APIRouter(prefix="/groups/{group_id}", tags=["settlements"])


@router.post("/settlements", status_code=status.HTTP_201_CREATED, response_model=SettlementRead)
def record_settlement(
    body: SettlementCreate, membership: GroupMember, db: DbSession
) -> Settlement:
    """Record a payment between two members; members only (AC-8)."""
    return settlement_service.record_settlement(db, membership.group, body)


@router.get("/settlements", response_model=list[SettlementRead])
def list_settlements(membership: GroupMember, db: DbSession) -> list[Settlement]:
    """List the group's payments in the order they were recorded; members only."""
    return settlement_service.list_settlements(db, membership.group)


@router.get("/balances", response_model=list[BalanceRead])
def get_balances(membership: GroupMember, db: DbSession) -> list[BalanceRead]:
    """Return every member's net balance, ordered by user ID; members only."""
    balances = calculate_balances(db, membership.group)
    return [
        BalanceRead(user_id=user_id, net_cents=net_cents)
        for user_id, net_cents in sorted(balances.items())
    ]


@router.get("/settlement-plan", response_model=list[TransferRead])
def get_settlement_plan(membership: GroupMember, db: DbSession) -> list[Transfer]:
    """Return the simplified payments that settle the group; members only (AC-4)."""
    return settlement_service.settlement_plan(db, membership.group)
