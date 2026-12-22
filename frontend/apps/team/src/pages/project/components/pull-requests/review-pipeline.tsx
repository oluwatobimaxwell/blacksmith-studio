import { Box } from '@chakra-ui/react'
import { SegmentedControl, type SegmentedControlOption } from '@blacksmith/ui-kit'
import { SectionHero } from '@blacksmith/common/section-hero'
import { pullRequestSummary, type OpenPullRequest } from '../../utils'

interface Props {
  pullRequests: OpenPullRequest[]
  options: SegmentedControlOption<string>[]
  selected: string
  onSelect: (state: string) => void
}

/** The sprint's pull requests at a glance: how many are open and what waits on whom, then their road from draft to
 *  ready to merge as a filter, picking a step to narrow the list. */
export function ReviewPipeline({ pullRequests, options, selected, onSelect }: Props) {
  const summary = pullRequestSummary(pullRequests)
  return (
    <SectionHero eyebrow="Pull requests" title={summary.title} line={summary.line}>
      {pullRequests.length > 0 && (
        <Box maxW="full" overflowX="auto">
          <SegmentedControl<string>
            options={options}
            value={selected}
            onChange={onSelect}
            size="sm"
            ariaLabel="Which pull requests"
            isFullWidth={false}
            w="max-content"
          />
        </Box>
      )}
    </SectionHero>
  )
}
