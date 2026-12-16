import { CreateRepoForm, GithubConnectPrompt, RepoSelectField, RepoTrigger } from '@blacksmith/common/repo-select'
import { Skeleton } from '@blacksmith/ui-kit'
import type { TeamSetup } from '../hooks'
import { NEW_REPO_FORM_ID } from '../types'

/** Under the choice: a repository they have, picked from a list that opens, and loads, only when asked for; or the
 *  form that makes a new one, once GitHub is connected, and then the one it made. */
export function RepoChooser({ setup }: { setup: TeamSetup }) {
  if (setup.source === 'existing') {
    return (
      <RepoSelectField
        workspaceId={setup.workspaceId}
        selectedRepoFullName={setup.repoFullName}
        onSelectRepo={setup.selectRepo}
        canCreateRepo={false}
      />
    )
  }
  if (setup.github.isLoading) return <Skeleton h="160px" borderRadius="lg" />
  if (!setup.github.isConnected) return <GithubConnectPrompt />
  if (setup.repoFullName) return <RepoTrigger selectionLabel={setup.repoFullName} onClick={setup.changeRepo} />
  return (
    <CreateRepoForm
      formId={NEW_REPO_FORM_ID}
      onCreated={setup.selectRepo}
      onCancel={() => {}}
      hideCancel
      hideSubmit
      onStatusChange={setup.reportRepoForm}
    />
  )
}
