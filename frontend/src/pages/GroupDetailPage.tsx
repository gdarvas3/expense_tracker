import { useCallback, type ReactElement } from 'react'
import { Link, useParams } from 'react-router'
import {
  addMember,
  createExpense,
  getBalances,
  getGroup,
  getSettlementPlan,
  listExpenses,
  listSettlements,
  listUsers,
  recordSettlement,
  removeMember,
} from '../api/endpoints'
import { AddMemberForm } from '../components/AddMemberForm'
import { BalanceList } from '../components/BalanceList'
import { ErrorMessage } from '../components/ErrorMessage'
import { ExpenseForm } from '../components/ExpenseForm'
import { ExpenseList } from '../components/ExpenseList'
import { MemberList } from '../components/MemberList'
import { SettlementForm } from '../components/SettlementForm'
import { SettlementList } from '../components/SettlementList'
import { SettlementPlan } from '../components/SettlementPlan'
import { useLoggedInUser } from '../context/currentUser'
import { useApiData } from '../hooks/useApiData'
import type {
  Balance,
  Expense,
  ExpenseInput,
  Group,
  Member,
  Settlement,
  SettlementInput,
  Transfer,
  User,
} from '../types/api'

/** Group page: expenses, payments, balances, the plan, and the forms that change them. */
export function GroupDetailPage(): ReactElement {
  const user = useLoggedInUser()
  const groupId = Number(useParams().groupId)
  const loadGroup = useCallback(
    /** Load the group with its members. */
    function loadGroup(): Promise<Group> {
      return getGroup(user.id, groupId)
    },
    [user.id, groupId],
  )
  const loadExpenses = useCallback(
    /** Load the group's expenses. */
    function loadExpenses(): Promise<Expense[]> {
      return listExpenses(user.id, groupId)
    },
    [user.id, groupId],
  )
  const loadSettlements = useCallback(
    /** Load the group's recorded payments. */
    function loadSettlements(): Promise<Settlement[]> {
      return listSettlements(user.id, groupId)
    },
    [user.id, groupId],
  )
  const loadBalances = useCallback(
    /** Load every member's net balance. */
    function loadBalances(): Promise<Balance[]> {
      return getBalances(user.id, groupId)
    },
    [user.id, groupId],
  )
  const loadPlan = useCallback(
    /** Load the simplified settlement plan. */
    function loadPlan(): Promise<Transfer[]> {
      return getSettlementPlan(user.id, groupId)
    },
    [user.id, groupId],
  )
  const group = useApiData(loadGroup)
  const users = useApiData(listUsers)
  const expenses = useApiData(loadExpenses)
  const settlements = useApiData(loadSettlements)
  const balances = useApiData(loadBalances)
  const plan = useApiData(loadPlan)

  /** Fetch all group data again: any change can move every balance and what derives from them. */
  function reloadGroupData(): void {
    group.reload()
    expenses.reload()
    settlements.reload()
    balances.reload()
    plan.reload()
  }

  /** Record the expense, then reload the group data. */
  async function handleAddExpense(expense: ExpenseInput): Promise<void> {
    await createExpense(user.id, groupId, expense)
    reloadGroupData()
  }

  /** Record the payment, then reload the group data. */
  async function handleRecordSettlement(settlement: SettlementInput): Promise<void> {
    await recordSettlement(user.id, groupId, settlement)
    reloadGroupData()
  }

  /** Add the member, then reload the group data. */
  async function handleAddMember(memberId: number): Promise<void> {
    await addMember(user.id, groupId, memberId)
    reloadGroupData()
  }

  /** Remove the member, then reload the group data. */
  async function handleRemoveMember(memberId: number): Promise<void> {
    await removeMember(user.id, groupId, memberId)
    reloadGroupData()
  }

  /** Tell whether this member is the current user with the admin role. */
  function isCurrentUserAdmin(member: Member): boolean {
    return member.user_id === user.id && member.role === 'admin'
  }

  // A non-member gets 403 on every group endpoint; showing the first message is enough (AC-7).
  if (group.error !== null) {
    return (
      <>
        <ErrorMessage message={group.error} />
        <Link to="/">Back to my groups</Link>
      </>
    )
  }
  if (group.data === null) {
    return <p>Loading…</p>
  }

  const members = group.data.members
  const memberIds = members.map(toUserId)
  const isAdmin = members.some(isCurrentUserAdmin)
  const userNames = toNameMap(users.data ?? [])
  const candidateIds = (users.data ?? []).map(toId).filter(isNotIn(memberIds))
  // Remount the forms when membership changes, so their participant lists start fresh.
  const membershipKey = memberIds.join(',')

  return (
    <>
      <Link to="/" className="back-link">
        ← My groups
      </Link>
      <div className="page-title">
        <h1>{group.data.name}</h1>
        <p className="meta">GROUP #{group.data.id} · {members.length} MEMBERS</p>
      </div>

      <div className="group-layout">
        {/* Decorative receipt framing; the tables inside stay plain, accessible tables. */}
        <div className="receipt">
          <p className="receipt-banner" aria-hidden="true">
            *** SHARED EXPENSES ***
          </p>
          <section aria-labelledby="expenses-heading">
            <h2 id="expenses-heading">Expenses</h2>
            <ErrorMessage message={expenses.error} />
            {expenses.data && <ExpenseList expenses={expenses.data} userNames={userNames} />}
          </section>
          <section className="receipt-section" aria-labelledby="payments-heading">
            <h2 id="payments-heading">Payments</h2>
            <ErrorMessage message={settlements.error} />
            {settlements.data && (
              <SettlementList settlements={settlements.data} userNames={userNames} />
            )}
          </section>
          <div className="receipt-footer" aria-hidden="true">
            <div className="barcode" />
            THANK YOU FOR SPLITTING FAIRLY
          </div>
        </div>

        <div className="group-side">
          <section className="panel">
            <h2>Balances</h2>
            <ErrorMessage message={balances.error} />
            {balances.data && <BalanceList balances={balances.data} userNames={userNames} />}
          </section>

          <section>
            <h2>Settlement plan</h2>
            <ErrorMessage message={plan.error} />
            {plan.data && <SettlementPlan transfers={plan.data} userNames={userNames} />}
          </section>

          <section className="panel">
            <h2>Add an expense</h2>
            <ExpenseForm
              key={membershipKey}
              members={members}
              userNames={userNames}
              defaultPayerId={user.id}
              onSubmit={handleAddExpense}
            />
          </section>

          <section className="panel">
            <h2>Record a payment</h2>
            <SettlementForm
              key={membershipKey}
              members={members}
              userNames={userNames}
              defaultPayerId={user.id}
              onSubmit={handleRecordSettlement}
            />
          </section>

          <section className="panel">
            <h2>Members</h2>
            <MemberList
              members={members}
              userNames={userNames}
              onRemove={isAdmin ? handleRemoveMember : undefined}
            />
            {isAdmin && (
              <AddMemberForm
                candidateIds={candidateIds}
                userNames={userNames}
                onAdd={handleAddMember}
              />
            )}
          </section>
        </div>
      </div>
    </>
  )
}

/** Map user IDs to user names. */
function toNameMap(users: User[]): Map<number, string> {
  return new Map(users.map(toNameEntry))
}

/** Return a user as an [id, name] pair. */
function toNameEntry(user: User): [number, string] {
  return [user.id, user.name]
}

/** Return the ID of a user. */
function toId(user: User): number {
  return user.id
}

/** Return the user ID of a member. */
function toUserId(member: Member): number {
  return member.user_id
}

/** Build a filter that keeps the user IDs missing from the given list. */
function isNotIn(excludedIds: number[]): (userId: number) => boolean {
  /** Tell whether the user ID is missing from the excluded list. */
  return function isNotExcluded(userId: number): boolean {
    return !excludedIds.includes(userId)
  }
}
