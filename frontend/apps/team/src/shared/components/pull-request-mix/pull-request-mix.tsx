import { createElement } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { TallyList } from '@/shared/components/tally-list'
import { PULL_REQUEST_LOOK, type PullRequestCount } from '@/shared/utils/pull-request-look'

/** The open pull requests by how their review stands, ready to merge first, each with its mark and count. */
export function PullRequestMix({ counts }: { counts: PullRequestCount[] }) {
  return (
    <TallyList
      empty="None open"
      items={counts.map(({ state, count }) => ({
        key: state,
        label: PULL_REQUEST_LOOK[state].group,
        count,
        mark: (
          <Flex color={PULL_REQUEST_LOOK[state].color}>
            {createElement(PULL_REQUEST_LOOK[state].icon, { size: 13, 'aria-hidden': true })}
          </Flex>
        ),
      }))}
    />
  )
}
