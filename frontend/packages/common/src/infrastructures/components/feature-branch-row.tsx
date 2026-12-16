import { GitBranch } from 'lucide-react'
import { RecordRow } from '@blacksmith/ui-kit'
import { StatusPill } from '../../previews/status-pill'
import { displayAddress } from '../../previews/utils'
import { formatRelativeTime } from '../../utils/format-relative-time'
import type { FeatureBranch } from '../utils/feature-branches'

/** One branch of the feature environment: its name, where it answers and when it last deployed, and how it stands;
 *  pressed to open it. */
export function FeatureBranchRow({ branch, onOpen }: { branch: FeatureBranch; onOpen: () => void }) {
  return (
    <RecordRow
      onClick={onOpen}
      start={<GitBranch size={15} aria-hidden />}
      title={branch.branch}
      subtitle={[
        branch.url && displayAddress(branch.url),
        branch.deployedAt && `Deployed ${formatRelativeTime(branch.deployedAt)}`,
      ]
        .filter(Boolean)
        .join(' · ')}
      end={<StatusPill status={branch.status} />}
    />
  )
}
