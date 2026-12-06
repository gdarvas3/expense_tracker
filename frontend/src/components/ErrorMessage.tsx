import type { ReactElement } from 'react'

interface ErrorMessageProps {
  message: string | null
}

/** Show an error message as an alert, or nothing when there is none. */
export function ErrorMessage({ message }: ErrorMessageProps): ReactElement | null {
  if (message === null) {
    return null
  }
  return (
    <p role="alert" className="error">
      {message}
    </p>
  )
}
