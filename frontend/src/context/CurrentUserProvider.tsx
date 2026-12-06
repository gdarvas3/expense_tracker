import { useState, type ReactElement, type ReactNode } from 'react'
import type { User } from '../types/api'
import { CurrentUserContext } from './currentUser'
import { clearStoredUser, loadStoredUser, storeUser } from './userStorage'

interface CurrentUserProviderProps {
  children: ReactNode
}

/** Provide the current user and the log-in and log-out actions to the app. */
export function CurrentUserProvider({ children }: CurrentUserProviderProps): ReactElement {
  const [user, setUser] = useState<User | null>(loadStoredUser)

  /** Remember the user and make them the current user. */
  function logIn(nextUser: User): void {
    storeUser(nextUser)
    setUser(nextUser)
  }

  /** Forget the remembered user and clear the current user. */
  function logOut(): void {
    clearStoredUser()
    setUser(null)
  }

  return <CurrentUserContext value={{ user, logIn, logOut }}>{children}</CurrentUserContext>
}
