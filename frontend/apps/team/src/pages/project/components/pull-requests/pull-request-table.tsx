import { Grid } from '@chakra-ui/react'
import type { Task } from '@blacksmith/api'
import { Surface, Text } from '@blacksmith/ui-kit'
import { PULL_REQUEST_COLUMNS, PULL_REQUEST_HEADS, type OpenPullRequest } from '../../utils'
import { PullRequestTableRow } from './pull-request-table-row'
import { byPage } from '@/shared/utils'

interface Props {
  pullRequests: OpenPullRequest[]
  taskHref: (task: Task) => string
  previewHref: (task: Task) => string
}

/** The open pull requests as one table: a head naming its columns on a wide screen, then a row each. */
export function PullRequestTable({ pullRequests, taskHref, previewHref }: Props) {
  return (
    <Surface as="section" aria-label="Open pull requests" borderRadius="xl" overflow="hidden" p={0}>
      <Grid
        columnGap="md"
        px="lg"
        py="sm"
        borderBottomWidth="1px"
        borderColor="border.subtle"
        sx={byPage({
          base: { display: 'none', gridTemplateColumns: PULL_REQUEST_COLUMNS.base },
          lg: { display: 'grid', gridTemplateColumns: PULL_REQUEST_COLUMNS.lg },
        })}
        aria-hidden
      >
        {PULL_REQUEST_HEADS.map((head) => (
          <Text key={head || 'actions'} as="span" variant="eyebrow" color="ink.faint">
            {head}
          </Text>
        ))}
      </Grid>
      <Grid as="ul" listStyleType="none" templateColumns="minmax(0, 1fr)">
        {pullRequests.map((pr) => (
          <PullRequestTableRow key={pr.task.id} pr={pr} href={taskHref(pr.task)} previewHref={previewHref(pr.task)} />
        ))}
      </Grid>
    </Surface>
  )
}
