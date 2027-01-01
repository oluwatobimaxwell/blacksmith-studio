import { memo } from 'react'
import type { CardBlock } from '../utils/turn-segments'
import { OutcomeLine } from './outcome-line'
import { PullRequestSummary } from './pull-request-summary'
import { SessionStoppedLine } from './session-stopped-line'

interface Props {
  blocks: CardBlock[]
  teammateName: string
  prUrl: string | null
}

/** What a run came to: the pull request it opened, as a card; how it stopped short, or that its session was ended for
 *  it, as a quiet line. */
export const CardList = memo(function CardList({ blocks, teammateName, prUrl }: Props) {
  return (
    <>
      {blocks.map((block) =>
        block.type === 'pull-request' ? (
          <PullRequestSummary key={block.id} run={block.run} prUrl={prUrl} />
        ) : block.run.stop_reason ? (
          <SessionStoppedLine key={block.id} reason={block.run.stop_reason} teammateName={teammateName} />
        ) : (
          <OutcomeLine key={block.id} run={block.run} isCarriedOn={block.isCarriedOn} />
        ),
      )}
    </>
  )
})
