import { ExternalLink, Github } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { Link as RouterLink } from 'react-router-dom'
import { Button, Flex, IconButton, IconTile, Link, RecordRow, Text, Tooltip } from '@blacksmith/ui-kit'
import { PULL_REQUEST_LOOK } from '@/shared/utils/pull-request-look'
import { pullRequestWait, type OpenPullRequest } from '../../utils'
import { PullRequestEnvironment } from './pull-request-environment'

interface Props {
  pr: OpenPullRequest
  href: string
  previewHref: string
}

/** One open pull request as a row of the page's list: its mark, title, number and code, who wrote it, how long it has
 *  waited (amber, then red, when a review or a change is slow) and its preview in a grey line, and the ways to its
 *  live preview and to GitHub at the end; its title opens its work. */
export function PullRequestRow({ pr, href, previewHref }: Props) {
  const look = PULL_REQUEST_LOOK[pr.state]
  const author = pr.task.teammate ?? pr.task.assignee
  const wait = pullRequestWait(pr)
  const { environment } = pr
  return (
    <RecordRow
      isOnPage
      titleLines={2}
      start={<IconTile icon={look.icon} color={look.color} size="sm" />}
      title={
        <Link as={RouterLink} to={href} color="inherit" title={pr.task.title}>
          {pr.task.title}
        </Link>
      }
      titleAfter={
        <Text as="span" fontSize="13px" color="ink.faint" whiteSpace="nowrap">
          #{pr.number} · {pr.task.code}
        </Text>
      }
      subtitle={
        <Flex as="span" align="center" gap="sm" wrap="wrap">
          <Text as="span">{author?.name ?? 'Nobody'}</Text>
          <Text as="span" color={wait.tone ?? undefined} fontWeight={wait.tone ? 500 : undefined}>
            {wait.text}
          </Text>
          {environment && <PullRequestEnvironment environment={environment} href={previewHref} />}
        </Flex>
      }
      end={
        <HStack spacing="xs">
          {environment?.url && (
            <Tooltip label="Visit its feature environment" openDelay={300}>
              <IconButton
                as="a"
                href={environment.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit the feature environment of #${pr.number}`}
                icon={<ExternalLink size={14} aria-hidden />}
                variant="ghost"
                size="sm"
              />
            </Tooltip>
          )}
          {pr.url && (
            <Button
              as="a"
              href={pr.url}
              target="_blank"
              rel="noopener noreferrer"
              variant="secondary"
              size="sm"
              leftIcon={<Github size={13} aria-hidden />}
            >
              GitHub
            </Button>
          )}
        </HStack>
      }
    />
  )
}
