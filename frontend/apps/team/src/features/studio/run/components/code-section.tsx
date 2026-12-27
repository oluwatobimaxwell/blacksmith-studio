import type { ReactNode } from 'react'
import { FileDiff, GitBranch } from 'lucide-react'
import pluralize from 'pluralize'
import { DetailRow } from '../../screen/components/details/detail-row'
import { DetailRows } from '../../screen/components/details/detail-rows'
import { DetailSection } from '../../screen/components/details/detail-section'
import type { BranchSyncState } from '../hooks/use-branch-sync'
import { BranchFlow } from './machines/branch-flow'
import { BranchSyncNote } from './machines/branch-sync-note'

interface Props {
  /** The work's branch, named before GitHub has been read for it, opening there when it can. */
  branch: { name: string; url: string | null }
  /** The branch it merges into, once known. */
  base?: string | null
  /** The machine's branch against GitHub, and syncing them. */
  sync: BranchSyncState
  /** Changes, opened beside the chat, and how many files. */
  changes: { onOpen: () => void; count: number }
  /** The branch's pull request, under the branch. */
  pullRequest?: ReactNode
  /** The other branches the chat works on, after its own. */
  otherBranches?: ReactNode
}

/** Where the work lands: its branch and the one it goes into, opening on GitHub, a note when the machine and GitHub
 *  differ, synced from here where they can be, its pull request, what it has changed, a click from its diff beside the
 *  chat, and any other branch it works on. */
export function CodeSection({ branch, base, sync, changes, pullRequest, otherBranches }: Props) {
  const files = changes.count > 0 ? pluralize('file', changes.count, true) : null
  return (
    <DetailSection id="code" label="Code" summary={files ? `${files} changed` : 'No changes yet'}>
      <DetailRows>
        <DetailRow
          icon={<GitBranch size={15} />}
          isMono={!!branch.name}
          isMuted={!branch.name}
          href={branch.url ?? undefined}
        >
          {branch.name ? <BranchFlow branch={branch.name} base={base ?? null} /> : 'Made at its first push'}
        </DetailRow>
        <BranchSyncNote sync={sync} />
        {pullRequest}
        <DetailRow icon={<FileDiff size={15} />} to={changes.onOpen} meta={files ?? 'None yet'}>
          View changes
        </DetailRow>
        {otherBranches}
      </DetailRows>
    </DetailSection>
  )
}
