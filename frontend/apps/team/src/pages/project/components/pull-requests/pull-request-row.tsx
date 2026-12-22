import { Link as RouterLink } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Flex, Link, RecordRow, Text } from '@blacksmith/ui-kit'
import { PULL_REQUEST_LOOK } from '@/shared/utils/pull-request-look'
import { pullRequestWait, type OpenPullRequest } from '../../utils'
import { PullRequestEnvironment } from './pull-request-environment'

interface Props {
  pr: OpenPullRequest
  href: string
  previewHref: string
}

/** One open pull request as a row of the page's list: its state's glyph, title and code, its number opening it on
 *  GitHub; then who wrote it, how long it has waited (amber, then red, when a review or a change is slow) and its
 *  preview, opening the Preview page. Its title opens its work. */
export function PullRequestRow({ pr, href, previewHref }: Props) {
  const look = PULL_REQUEST_LOOK[pr.state]
  const Icon = look.icon
  const author = pr.task.teammate ?? pr.task.assignee
  const wait = pullRequestWait(pr)
  return (
    <RecordRow
      isOnPage
      titleLines={2}
      start={
        <Box as="span" display="inline-flex" color={look.color} role="img" aria-label={look.group}>
          <Icon size={16} aria-hidden />
        </Box>
      }
      title={
        <Link as={RouterLink} to={href} color="inherit" title={pr.task.title}>
          {pr.task.title}
        </Link>
      }
      titleAfter={
        <Text as="span" fontSize="13px" color="ink.faint" whiteSpace="nowrap">
          {pr.url ? (
            <Link href={pr.url} isExternal color="inherit" _hover={{ color: 'ink' }}>
              #{pr.number}
            </Link>
          ) : (
            `#${pr.number}`
          )}{' '}
          · {pr.task.code}
        </Text>
      }
      subtitle={
        <Flex as="span" align="center" gap="sm" wrap="wrap">
          <Text as="span">{author?.name ?? 'Nobody'}</Text>
          <Text as="span" color={wait.tone ?? undefined} fontWeight={wait.tone ? 500 : undefined}>
            {wait.text}
          </Text>
          {pr.environment && <PullRequestEnvironment environment={pr.environment} href={previewHref} />}
        </Flex>
      }
    />
  )
}
