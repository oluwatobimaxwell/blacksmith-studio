import { GitBranch, Github, PanelLeft, X } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { IconButton, LabelChip, Link, Text, Toolbar } from '@blacksmith/ui-kit'
import type { UseCodebaseSummaryResult } from '@/shared/hooks'

interface CodebaseHeaderProps {
  summary: UseCodebaseSummaryResult
  projectName: string
  repoFullName: string | null | undefined
  onLeave: () => void
  areFilesOpen: boolean
  onToggleFiles: () => void
}

/**
 * The one bar on a page that has no rail.
 *
 * Full screen means the code gets the viewport, so the context that
 * would have been a breadcrumb and a header panel is one row instead:
 * which project, which repository, which commit, and the two things
 * you can do — refresh it, or leave.
 *
 * Saying which branch and which commit is not decoration. The page
 * shows a checkout, not GitHub, and that checkout is a branch as of
 * the last job that touched it, so it can be behind what somebody
 * pushed five minutes ago. Together the repository, the branch, the
 * commit and the time are one sentence about what is on screen, which
 * is the whole job of this row's left half. Refresh is the rebuild
 * that already exists.
 *
 * Its right half is one labelled action and two icons. It was two
 * labelled buttons of different weights, which read as a choice
 * between them when only one is a thing anybody comes here to do:
 * running the project on your own machine is the step nobody can
 * guess, and refreshing a checkout is maintenance that a universally
 * understood icon says just as well.
 */
export function CodebaseHeader({
  summary,
  projectName,
  repoFullName,
  onLeave,
  areFilesOpen,
  onToggleFiles,
}: CodebaseHeaderProps) {
  const stamp = [summary.commit, summary.synced].filter(Boolean).join(' · ')

  return (
    <Toolbar
      start={
        <Flex align="center" gap="md" minW={0}>
          {/* Collapsing the tree is what gives a long file the whole
              screen, and reopening it has to be in the same place. */}
          <IconButton
            aria-label={areFilesOpen ? 'Hide the files' : 'Show the files'}
            aria-pressed={areFilesOpen}
            icon={<PanelLeft size={15} aria-hidden />}
            variant="ghost"
            size="sm"
            onClick={onToggleFiles}
          />
          <Text fontSize="13.5px" fontWeight={600} color="ink" noOfLines={1} flexShrink={0}>
            {projectName}
          </Text>

          {repoFullName && (
            <Link
              href={`https://github.com/${repoFullName}`}
              isExternal
              display="flex"
              alignItems="center"
              gap="sm"
              minW={0}
              color="ink.muted"
              _hover={{ color: 'accent', textDecoration: 'none' }}
            >
              <Flex as="span" flexShrink={0}>
                <Github size={13} aria-hidden />
              </Flex>
              <Text as="span" fontFamily="mono" fontSize="12.5px" noOfLines={1} minW={0}>
                {repoFullName}
              </Text>
            </Link>
          )}

          {/* Blank for a detached checkout, and for every snapshot
              taken before the branch was recorded — so it is absent
              rather than an empty chip where a name goes. */}
          {summary.branch && (
            <LabelChip
              leading={<GitBranch size={12} aria-hidden />}
              isMuted
              // A ground under it, unlike the commit stamp beside it.
              // Borderless the chip reads as more grey text in a row
              // that already has three kinds, and the branch is the
              // one piece here that changes and that people scan for.
              bg="surface.subtle"
              borderRadius="md"
              flexShrink={0}
              display={{ base: 'none', md: 'flex' }}
            >
              <Text as="span" fontFamily="mono" fontSize="12px">
                {summary.branch}
              </Text>
            </LabelChip>
          )}

          {stamp && (
            <Text
              as="span"
              fontFamily="mono"
              fontSize="11.5px"
              color="ink.faint"
              flexShrink={0}
              display={{ base: 'none', lg: 'block' }}
            >
              {stamp}
            </Text>
          )}
        </Flex>
      }
      end={
        <Flex align="center" gap="sm" flexShrink={0}>
          {/* Explicit rather than `onClose`, which `Toolbar` drops as
              soon as `end` is set — and with no rail this is the only
              way back to the project. */}
          <IconButton
            aria-label="Back to the project"
            icon={<X size={16} aria-hidden />}
            variant="ghost"
            onClick={onLeave}
          />
        </Flex>
      }
    />
  )
}
