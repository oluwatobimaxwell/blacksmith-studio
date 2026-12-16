import { Box, VStack } from '@chakra-ui/react'
import { Github } from 'lucide-react'
import { Alert, EmptyState, RecordList, SearchInput, Text } from '@blacksmith/ui-kit'
import type { GithubRepo } from '../hooks/use-github-repos'
import { useRepoPicker, type UseRepoPickerResult } from '../hooks/use-repo-picker'
import { RepoRow } from './repo-row'
import { ScopeSelector } from './scope-selector'

interface RepoPickerProps {
  selectedRepoFullName: string
  onSelect: (repo: GithubRepo) => void
  /** Rendered when the caller's account hasn't connected GitHub yet.
   * Pass the wiring the host app uses to start the OAuth flow. */
  notConnectedSlot?: React.ReactNode
  /** Rendered when the repo list request fails — usually a stale
   * OAuth token that still LOOKS connected on our side. Pass a slot
   * that walks the user to reconnect; falls back to a generic
   * "try again" alert when omitted. */
  errorSlot?: React.ReactNode
  /** Rendered under the list, and ONLY under the list. For anything
   * that only makes sense once GitHub is reachable — "create a new
   * repository" under a Connect button offers to make a repo on an
   * account we cannot see. The caller cannot make this call itself:
   * which of the three states is showing is decided here. */
  footerSlot?: React.ReactNode
  /** Marks the repos already linked to a project in this workspace,
   *  and stops them being picked. */
  workspaceId?: string
}

/**
 * Vercel-style repo browser — searchable list of every repo the
 * user's connected GitHub account has access to. Single click on a
 * row selects; the parent form holds the chosen `repoFullName`.
 *
 * Backed by `/api/github/repos/?q=` which filters by substring and
 * returns the 30 most-recent repos by push date.
 */
export function RepoPicker({
  selectedRepoFullName,
  onSelect,
  notConnectedSlot,
  errorSlot,
  footerSlot,
  workspaceId,
}: RepoPickerProps) {
  const picker = useRepoPicker({ workspaceId })

  if (!picker.isConnectionLoading && !picker.isConnected && notConnectedSlot) {
    return <>{notConnectedSlot}</>
  }

  if (picker.isError && errorSlot) {
    return <>{errorSlot}</>
  }

  return (
    <VStack align="stretch" spacing="sm">
      <ScopeSelector
        scope={picker.scope}
        scopes={picker.scopes}
        isLoading={picker.isScopesLoading}
        onChange={picker.setScope}
      />
      <SearchInput
        placeholder="Search repositories"
        value={picker.query}
        onChange={(e) => picker.setQuery(e.target.value)}
        onClear={picker.clearQuery}
        aria-label="Search repositories"
      />
      <RepoList picker={picker} selectedRepoFullName={selectedRepoFullName} onSelect={onSelect} />
      {/* Not while the connection is still resolving, and not under
          the fallback alert either. Both render this branch without a
          reachable account behind it, which is exactly what the slot
          exists to stay out of. */}
      {picker.isConnected && !picker.isError && footerSlot}
    </VStack>
  )
}

interface RepoListProps {
  picker: UseRepoPickerResult
  selectedRepoFullName: string
  onSelect: (repo: GithubRepo) => void
}

function RepoList({ picker, selectedRepoFullName, onSelect }: RepoListProps) {
  if (picker.isError) {
    return (
      <Alert intent="danger" title="Couldn't load your repositories">
        Refresh the page or try again in a moment.
      </Alert>
    )
  }

  if (!picker.isLoading && picker.repos.length === 0) {
    return picker.query.trim() ? <NoMatches query={picker.query} /> : <NoRepos />
  }

  return (
    <RecordList
      items={picker.repos}
      isLoading={picker.isLoading}
      skeletonRows={4}
      getItemKey={(repo) => repo.id}
      renderItem={(repo) => {
        const isSelected = repo.full_name === selectedRepoFullName
        return (
          <RepoRow
            repo={repo}
            isSelected={isSelected}
            // The project already on it is the selected one when this
            // list is changing a project's own repo.
            linkedTo={isSelected ? '' : (repo.linked_project_name ?? '')}
            onSelect={() => onSelect(repo)}
          />
        )
      }}
      maxH="300px"
      overflowY="auto"
    />
  )
}

function NoMatches({ query }: { query: string }) {
  return (
    <Box py="md">
      <EmptyState
        py="lg"
        icon={<Github />}
        title="No matching repositories"
        description={
          <Text variant="muted">
            Nothing in your account matches{' '}
            <Text as="span" fontFamily="mono">
              {query.trim()}
            </Text>
            . Try a different name.
          </Text>
        }
      />
    </Box>
  )
}

function NoRepos() {
  return (
    <Box py="md">
      <EmptyState
        py="lg"
        icon={<Github />}
        title="No repositories yet"
        description="Create a repo on GitHub and it'll show up here."
      />
    </Box>
  )
}
