import type { ReactElement } from 'react'
import type { Settlement } from '../types/api'

interface SettlementListProps {
  settlements: Settlement[]
  userNames: Map<number, string>
}

/** The payments recorded between members, in the order they were recorded. */
export function SettlementList({ settlements, userNames }: SettlementListProps): ReactElement {
  /** Return the user's name, or "User <id>" when the name is not known. */
  function nameOf(userId: number): string {
    return userNames.get(userId) ?? `User ${userId}`
  }

  /** Render one payment as a table row. */
  function renderSettlement(settlement: Settlement): ReactElement {
    return (
      <tr key={settlement.id}>
        <td>{nameOf(settlement.payer_id)}</td>
        <td>{nameOf(settlement.payee_id)}</td>
        <td className="amount">{settlement.amount}</td>
      </tr>
    )
  }

  if (settlements.length === 0) {
    return <p>No payments yet.</p>
  }
  return (
    <table aria-label="Payments">
      <thead>
        <tr>
          <th>From</th>
          <th>To</th>
          <th className="amount">Amount</th>
        </tr>
      </thead>
      <tbody>{settlements.map(renderSettlement)}</tbody>
    </table>
  )
}
