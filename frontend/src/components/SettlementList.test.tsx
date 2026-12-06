import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { REPAYMENT, USER_NAMES } from '../test/fixtures'
import { SettlementList } from './SettlementList'

describe('SettlementList', function settlementListSuite() {
  it('shows who paid whom and how much', function showsPayment() {
    render(<SettlementList settlements={[REPAYMENT]} userNames={USER_NAMES} />)

    expect(screen.getByRole('table', { name: 'Payments' })).toBeInTheDocument()
    expect(screen.getByRole('row', { name: 'Bob Alice 15.00' })).toBeInTheDocument()
  })

  it('says so when no payment has been recorded', function showsEmptyState() {
    render(<SettlementList settlements={[]} userNames={USER_NAMES} />)

    expect(screen.getByText('No payments yet.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
