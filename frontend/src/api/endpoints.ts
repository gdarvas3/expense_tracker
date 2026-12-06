/** One typed function per backend endpoint; userId is the caller (sent as X-User-Id). */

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
import { apiRequest } from './client'

/** List all users. */
export function listUsers(): Promise<User[]> {
  return apiRequest({ method: 'GET', path: '/users' })
}

/** Create a user with the given name. */
export function createUser(name: string): Promise<User> {
  return apiRequest({ method: 'POST', path: '/users', body: { name } })
}

/** List the groups the caller is a member of. */
export function listGroups(userId: number): Promise<Group[]> {
  return apiRequest({ method: 'GET', path: '/groups', userId })
}

/** Create a group; the caller becomes its admin. */
export function createGroup(userId: number, name: string): Promise<Group> {
  return apiRequest({ method: 'POST', path: '/groups', userId, body: { name } })
}

/** Load one group with its members. */
export function getGroup(userId: number, groupId: number): Promise<Group> {
  return apiRequest({ method: 'GET', path: `/groups/${groupId}`, userId })
}

/** Add a user to the group (admin only). */
export function addMember(userId: number, groupId: number, memberId: number): Promise<Member> {
  return apiRequest({
    method: 'POST',
    path: `/groups/${groupId}/members`,
    userId,
    body: { user_id: memberId },
  })
}

/** Remove a member from the group (admin only). */
export function removeMember(userId: number, groupId: number, memberId: number): Promise<void> {
  return apiRequest({ method: 'DELETE', path: `/groups/${groupId}/members/${memberId}`, userId })
}

/** List the group's expenses. */
export function listExpenses(userId: number, groupId: number): Promise<Expense[]> {
  return apiRequest({ method: 'GET', path: `/groups/${groupId}/expenses`, userId })
}

/** Record a new expense in the group. */
export function createExpense(
  userId: number,
  groupId: number,
  expense: ExpenseInput,
): Promise<Expense> {
  return apiRequest({ method: 'POST', path: `/groups/${groupId}/expenses`, userId, body: expense })
}

/** Record a payment between two members. */
export function recordSettlement(
  userId: number,
  groupId: number,
  settlement: SettlementInput,
): Promise<Settlement> {
  return apiRequest({
    method: 'POST',
    path: `/groups/${groupId}/settlements`,
    userId,
    body: settlement,
  })
}

/** List the group's recorded payments. */
export function listSettlements(userId: number, groupId: number): Promise<Settlement[]> {
  return apiRequest({ method: 'GET', path: `/groups/${groupId}/settlements`, userId })
}

/** Load every member's net balance. */
export function getBalances(userId: number, groupId: number): Promise<Balance[]> {
  return apiRequest({ method: 'GET', path: `/groups/${groupId}/balances`, userId })
}

/** Load the simplified list of payments that settles the group. */
export function getSettlementPlan(userId: number, groupId: number): Promise<Transfer[]> {
  return apiRequest({ method: 'GET', path: `/groups/${groupId}/settlement-plan`, userId })
}
