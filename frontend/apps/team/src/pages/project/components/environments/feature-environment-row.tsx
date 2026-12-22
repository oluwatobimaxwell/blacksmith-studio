import { ExternalLink, GitBranch } from 'lucide-react'
import { IconButton, IconTile, RecordRow, Tooltip } from '@blacksmith/ui-kit'
import { StatusPill } from '@blacksmith/common/previews'
import type { FeatureEnvironmentRow as Row } from '../../utils'

/** One branch's feature environment as a row of the page's list: the branch, how it stands, when it was last
 *  deployed, and the way to visit it. */
export function FeatureEnvironmentRow({ row }: { row: Row }) {
  return (
    <RecordRow
      isOnPage
      start={<IconTile icon={GitBranch} size="sm" />}
      title={row.branch}
      titleAfter={<StatusPill status={row.status} isPlain />}
      subtitle={row.when}
      end={
        row.url ? (
          <Tooltip label="Visit" openDelay={300}>
            <IconButton
              as="a"
              href={row.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Visit ${row.branch}`}
              icon={<ExternalLink size={14} aria-hidden />}
              variant="ghost"
              size="sm"
            />
          </Tooltip>
        ) : undefined
      }
    />
  )
}
