import { Link } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Flex, Text, Tooltip } from '@blacksmith/ui-kit'
import { GithubMark } from '@blacksmith/common'
import type { OverlayRouteState } from '@blacksmith/common/hooks'
import { GithubPopup } from './github-popup'
import type { RepoStatusMeta } from './use-project-brand'

interface RepoLineProps {
  repoUrl: string | null
  repoFullName: string
  status: RepoStatusMeta
  githubSettingsPath: string
  settingsLinkState: OverlayRouteState
  onNavigate: () => void
}

const LINE = {
  align: 'center',
  gap: '6px',
  minW: 0,
  maxW: 'full',
  color: 'ink.muted',
  transition: 'color 0.14s ease',
  _hover: { color: 'ink' },
} as const

/** The project's repository under its name, with a dot for how its GitHub connection stands: it opens the repo, or,
 *  with none linked, the GitHub settings to link one. The tooltip says how it stands and why. */
export function RepoLine({
  repoUrl,
  repoFullName,
  status,
  githubSettingsPath,
  settingsLinkState,
  onNavigate,
}: RepoLineProps) {
  const body = (
    <>
      <span>
        <GithubMark size={12} aria-hidden />
      </span>
      <Text as="span" variant="mono" fontSize="12px" noOfLines={1} color="inherit">
        {repoFullName || 'Link a repository'}
      </Text>
      <Box boxSize="6px" borderRadius="full" bg={status.color} flexShrink={0} />
    </>
  )
  return (
    <Tooltip
      label={<GithubPopup repoFullName={repoFullName} status={status} />}
      placement="bottom-start"
      hasArrow
      openDelay={250}
    >
      {repoUrl ? (
        <Flex
          as="a"
          href={repoUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open ${repoFullName} on GitHub`}
          {...LINE}
        >
          {body}
        </Flex>
      ) : (
        <Flex
          as={Link}
          to={githubSettingsPath}
          state={settingsLinkState}
          onClick={onNavigate}
          aria-label="Fix the GitHub connection"
          {...LINE}
        >
          {body}
        </Flex>
      )}
    </Tooltip>
  )
}
