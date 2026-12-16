import { useEffect, useState } from 'react'
import {
  GITHUB_PERMISSION_REQUIRED,
  REPO_NAME_TAKEN,
  VALID_REPO_NAME,
  useCreateGithubRepo,
  useGithubInstallation,
  useGithubScopes,
  useRepoNameAvailability,
  type GithubRepo,
} from '../../github'
import { nextRepoName } from '../utils'

export interface CreateRepoFormStatus {
  canSubmit: boolean
  isPending: boolean
}

interface Options {
  initialName: string
  onCreated: (repo: GithubRepo) => void
  onStatusChange?: (status: CreateRepoFormStatus) => void
}

/** The create-repository form's state: whose account it goes on, the
 *  name, whether it is free there, the install it needs, and the create
 *  call. */
export function useCreateRepoForm({ initialName, onCreated, onStatusChange }: Options) {
  const [name, setNameState] = useState(initialName)
  const [isEdited, setEdited] = useState(false)
  const [isPrivate, setPrivate] = useState(true)
  const [refused, setRefused] = useState('')
  const create = useCreateGithubRepo()
  const scopes = useGithubScopes({ startsPersonal: true })
  const { connection } = scopes
  const installation = useGithubInstallation({ enabled: scopes.isConnected })
  const owner = scopes.scope?.login ?? ''
  // Their own account goes through the default; an organisation is named.
  const isOrg = scopes.scope?.kind === 'org'
  // Waits for their organisations: one of those may be whose account it goes on.
  const availability = useRepoNameAvailability(name, scopes.isConnected && !scopes.isLoading, isOrg ? owner : '')

  const trimmed = name.trim()
  const isValid = VALID_REPO_NAME.test(trimmed)
  // An organisation is only offered once Blacksmith is installed on it,
  // so the install on their own account matters only for their own.
  const isBlocked =
    create.apiError?.code === GITHUB_PERMISSION_REQUIRED || (!isOrg && installation.isInstalled === false)
  const isTakenOnCreate = create.apiError?.code === REPO_NAME_TAKEN

  // A suggested name is checked before it is shown, and swapped for
  // a free variant when they already hold one by that name.
  const [isDefaultSettled, setDefaultSettled] = useState(initialName === '')
  const isUnconnected = connection.isFetched && !connection.data
  useEffect(() => {
    if (isDefaultSettled) return
    if (isEdited || isUnconnected) {
      setDefaultSettled(true)
      return
    }
    if (availability.status === 'taken' && availability.suggestion) {
      setNameState(availability.suggestion)
    }
    if (availability.status !== 'idle' && availability.status !== 'checking') {
      setDefaultSettled(true)
    }
  }, [isDefaultSettled, isEdited, isUnconnected, availability.status, availability.suggestion])
  const isSettlingDefault = !isDefaultSettled

  const isTaken = availability.status === 'taken' || isTakenOnCreate
  const suggestion = availability.suggestion || nextRepoName(refused || trimmed)
  const canSubmit =
    isValid && !isBlocked && !create.isPending && (availability.status === 'free' || availability.status === 'unknown')

  useEffect(() => {
    onStatusChange?.({ canSubmit, isPending: create.isPending })
  }, [onStatusChange, canSubmit, create.isPending])

  const setName = (value: string) => {
    setEdited(true)
    setNameState(value)
    if (create.isError) create.reset()
  }

  const setScope = (scope: Parameters<typeof scopes.setScope>[0]) => {
    scopes.setScope(scope)
    if (create.isError) create.reset()
  }

  const recheckAccess = async () => {
    const { data } = await installation.refetch()
    if (data?.installed) create.reset()
  }

  const submit = () => {
    if (!canSubmit) return
    create.mutate(
      { body: { name: trimmed, private: isPrivate, ...(isOrg && { owner }) } },
      {
        onSuccess: (repo) => onCreated(repo),
        onError: () => setRefused(trimmed),
      },
    )
  }

  return {
    name,
    setName,
    trimmed,
    isPrivate,
    setPrivate,
    owner,
    isOrg,
    scope: scopes.scope,
    scopes: scopes.scopes,
    setScope,
    isScopesLoading: scopes.isLoading,
    isValid,
    isBlocked,
    isTaken,
    isTakenOnCreate,
    suggestion,
    takenName: refused || trimmed,
    nameStatus: availability.status,
    isSettlingDefault,
    canSubmit,
    submit,
    recheckAccess,
    create,
    installation,
  }
}
