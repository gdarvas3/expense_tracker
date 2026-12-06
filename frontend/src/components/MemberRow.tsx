import type { ReactElement } from 'react'
import type { Member } from '../types/api'

interface MemberRowProps {
  member: Member
  name: string
  /** Present only when the caller is the group admin. */
  onRemove?(userId: number): void
}

/** One member with their role and, for the admin, a remove button. */
export function MemberRow({ member, name, onRemove }: MemberRowProps): ReactElement {
  /** Ask the parent to remove this member. */
  function handleRemoveClick(): void {
    onRemove?.(member.user_id)
  }

  return (
    <li>
      {name}
      {member.role === 'admin' && ' (admin)'}
      {onRemove !== undefined && member.role !== 'admin' && (
        <button type="button" className="link-button" onClick={handleRemoveClick}>
          Remove {name}
        </button>
      )}
    </li>
  )
}
