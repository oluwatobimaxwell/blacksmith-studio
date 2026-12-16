import { Box } from '@chakra-ui/react'
import { Check, Lock, LockOpen } from 'lucide-react'
import { Flex, RecordRow, Text, Tooltip } from '@blacksmith/ui-kit'
import type { GithubRepo } from '../hooks/use-github-repos'
import { formatRepoPushed } from '../utils/format-repo-pushed'

interface RepoRowProps {
  repo: GithubRepo
  isSelected: boolean
  onSelect: () => void
  /** The workspace project already built on this repo. A repo carries
   *  one project per workspace, so a linked row can't be picked. */
  linkedTo?: string
}

export function RepoRow({ repo, isSelected, onSelect, linkedTo = '' }: RepoRowProps) {
  const isLinked = linkedTo !== ''
  return (
    <Tooltip
      label={isLinked ? `${linkedTo} already uses this repo in this workspace.` : undefined}
      isDisabled={!isLinked}
      placement="top"
      hasArrow
    >
      <Box>
        <RecordRow
          title={repo.name}
          aria-label={repo.full_name}
          start={
            repo.visibility === 'private' ? (
              <Lock size={14} aria-label="Private" />
            ) : (
              <LockOpen size={14} aria-label="Public" />
            )
          }
          end={
            <Flex align="center" gap="sm">
              <Text fontSize="12px" color="ink.muted" noOfLines={1}>
                {isLinked ? `Linked to ${linkedTo}` : repo.pushed_at && formatRepoPushed(repo.pushed_at)}
              </Text>
              {isSelected && (
                <Box color="accent" display="inline-flex">
                  <Check size={15} aria-label="Selected" />
                </Box>
              )}
            </Flex>
          }
          onClick={isLinked ? undefined : onSelect}
          hideChevron
          isCompact
          isDimmed={isLinked}
        />
      </Box>
    </Tooltip>
  )
}
