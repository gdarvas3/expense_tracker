import { useCallback, useState, type ChangeEvent, type FormEvent, type ReactElement } from 'react'
import { Link } from 'react-router'
import { createGroup, listGroups } from '../api/endpoints'
import { ErrorMessage } from '../components/ErrorMessage'
import { useLoggedInUser } from '../context/currentUser'
import { useApiData } from '../hooks/useApiData'
import { useAsyncAction } from '../hooks/useAsyncAction'
import type { Group } from '../types/api'

/** List of the caller's groups, with a form to create a new one. */
export function GroupListPage(): ReactElement {
  const user = useLoggedInUser()
  const loadGroups = useCallback(
    /** Load the groups of the logged-in user. */
    function loadGroups(): Promise<Group[]> {
      return listGroups(user.id)
    },
    [user.id],
  )
  const groups = useApiData(loadGroups)
  const [newGroupName, setNewGroupName] = useState('')
  const creation = useAsyncAction(createAndShowGroup)

  /** Keep the typed group name in state. */
  function handleNameChange(event: ChangeEvent<HTMLInputElement>): void {
    setNewGroupName(event.target.value)
  }

  /** Create the group, then reload the list. */
  async function createAndShowGroup(name: string): Promise<void> {
    await createGroup(user.id, name)
    groups.reload()
  }

  /** Create the group and clear the name field on success. */
  async function handleCreateGroup(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (await creation.run(newGroupName.trim())) {
      setNewGroupName('')
    }
  }

  return (
    <>
      <h1>My groups</h1>
      <ErrorMessage message={groups.error} />
      {groups.data?.length === 0 && <p>You are not a member of any group yet.</p>}
      <ul className="group-list">{groups.data?.map(renderGroupLink)}</ul>

      <section className="panel">
        <h2>New group</h2>
        <form onSubmit={handleCreateGroup}>
          <label htmlFor="new-group-name">Name</label>
          <input id="new-group-name" value={newGroupName} onChange={handleNameChange} required />
          <button type="submit">Create group</button>
        </form>
        <ErrorMessage message={creation.error} />
      </section>
    </>
  )
}

/** Render one group as a link to its page. */
function renderGroupLink(group: Group): ReactElement {
  return (
    <li key={group.id}>
      <Link to={`/groups/${group.id}`}>{group.name}</Link>
    </li>
  )
}
