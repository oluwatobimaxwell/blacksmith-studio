import { Link as RouterLink } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Button, Flex } from '@blacksmith/ui-kit'
import type { PullRequestState } from '@/shared/utils/pull-request-look'
import { pullRequestPipeline, pullRequestSummary, type OpenPullRequest } from '../../utils'
import { SectionHero } from '@blacksmith/common/section-hero'
import { PipelineStep } from './pipeline-step'
import { byPage } from '@/shared/utils'

interface Props {
  pullRequests: OpenPullRequest[]
  selected: PullRequestState | null
  onSelect: (state: PullRequestState) => void
  /** The codebase, where the branches behind them are read. */
  codebaseHref: string
}

/** The sprint's pull requests at a glance: how many are open and what waits on whom, then their road from draft to
 *  ready to merge, a step each, picking one to narrow the list. */
export function ReviewPipeline({ pullRequests, selected, onSelect, codebaseHref }: Props) {
  const summary = pullRequestSummary(pullRequests)
  return (
    <SectionHero
      eyebrow="Pull requests"
      title={summary.title}
      line={summary.line}
      action={
        <Button as={RouterLink} to={codebaseHref} variant="secondary" size="sm" flexShrink={0}>
          Codebase
        </Button>
      }
    >
      <Flex
        align="stretch"
        sx={byPage({ base: { flexDirection: 'column', gap: 'sm' }, md: { flexDirection: 'row', gap: 'xs' } })}
      >
        {pullRequestPipeline(pullRequests).map((step, index) => (
          <Flex
            key={step.state}
            align="center"
            gap="xs"
            flex={1}
            minW={0}
            sx={byPage({ base: { flexDirection: 'column' }, md: { flexDirection: 'row' } })}
          >
            {index > 0 && (
              <Box
                color="ink.faint"
                flexShrink={0}
                aria-hidden
                sx={byPage({ base: { display: 'none' }, md: { display: 'block' } })}
              >
                <ChevronRight size={16} />
              </Box>
            )}
            <PipelineStep step={step} isSelected={selected === step.state} onSelect={() => onSelect(step.state)} />
          </Flex>
        ))}
      </Flex>
    </SectionHero>
  )
}
