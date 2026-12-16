import { Link as RouterLink } from 'react-router-dom'
import { ExternalLink, Github } from 'lucide-react'
import { Grid, HStack } from '@chakra-ui/react'
import { Avatar, Button, Flex, IconButton, IconTile, Link, Text, Tooltip } from '@blacksmith/ui-kit'
import { PULL_REQUEST_LOOK } from '@/shared/utils/pull-request-look'
import { PULL_REQUEST_COLUMNS, pullRequestWait, type OpenPullRequest } from '../../utils'
import { PullRequestEnvironment } from './pull-request-environment'
import { byPage } from '@/shared/utils'

interface Props {
  pr: OpenPullRequest
  href: string
  previewHref: string
}

/** One open pull request across the table: its mark, title and number, who wrote it, its preview, how long it has
 *  waited (amber, then red, when a review or a change is slow), and the ways to its live preview and to GitHub. */
export function PullRequestTableRow({ pr, href, previewHref }: Props) {
  const look = PULL_REQUEST_LOOK[pr.state]
  const author = pr.task.teammate ?? pr.task.assignee
  const wait = pullRequestWait(pr)
  const { environment } = pr
  return (
    <Grid
      as="li"
      alignItems="center"
      columnGap="md"
      rowGap="sm"
      sx={byPage({
        base: { gridTemplateColumns: PULL_REQUEST_COLUMNS.base, px: 'md' },
        md: { px: 'lg' },
        lg: { gridTemplateColumns: PULL_REQUEST_COLUMNS.lg },
      })}
      py="md"
      borderTopWidth="1px"
      borderColor="border.subtle"
      _first={{ borderTopWidth: 0 }}
      transition="background 0.16s ease"
      _hover={{ bg: 'surface.subtle' }}
    >
      <Flex align="center" gap="md" minW={0}>
        <IconTile icon={look.icon} color={look.color} size="md" />
        <Flex direction="column" gap="2px" minW={0}>
          <Link
            as={RouterLink}
            to={href}
            fontSize="14px"
            fontWeight={500}
            lineHeight="1.4"
            color="ink"
            noOfLines={2}
            title={pr.task.title}
          >
            {pr.task.title}
          </Link>
          <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" noOfLines={1}>
            #{pr.number} · {pr.task.code} · {pr.task.github_branch}
          </Text>
        </Flex>
      </Flex>
      <Flex align="center" gap="sm" minW={0}>
        {author && <Avatar size="xs" name={author.name} src={author.avatar_url || undefined} />}
        <Text as="span" fontSize="12.5px" color="ink.subtle" noOfLines={1}>
          {author?.name ?? 'Nobody'}
        </Text>
      </Flex>
      <Flex minW={0}>
        {environment ? (
          <PullRequestEnvironment environment={environment} href={previewHref} />
        ) : (
          <Text fontSize="12px" color="ink.faint">
            No preview
          </Text>
        )}
      </Flex>
      <Text as="span" fontSize="12px" color={wait.tone ?? 'ink.muted'} fontWeight={wait.tone ? 500 : 400}>
        {wait.text}
      </Text>
      <HStack spacing="xs" justify="flex-end">
        {environment?.url && (
          <Tooltip label="Visit its feature environment" openDelay={300}>
            <IconButton
              as="a"
              href={environment.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Visit the feature environment of #${pr.number}`}
              icon={<ExternalLink size={14} aria-hidden />}
              variant="subtle"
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
    </Grid>
  )
}
