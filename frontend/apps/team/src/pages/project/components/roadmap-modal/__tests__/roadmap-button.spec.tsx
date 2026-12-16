import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@blacksmith/test-utils'
import type { Agent } from '@blacksmith/api'
import { RoadmapButton } from '../roadmap-button'

const arc = vi.hoisted(() => ({ narrative: null as string | null }))

vi.mock('@/api/hooks/projects', () => ({
  useProjectArc: () => ({ data: arc.narrative ? arc : null, isLoading: false }),
}))

const ADAEZE = { name: 'Adaeze Okafor' } as unknown as Agent

const LONG =
  'You are moving from following a ticket to shaping one. The next two ' +
  'sprints put you closer to the payment edges, where the failure cases ' +
  'are the design. Expect to be asked why more often than how, and to ' +
  'have opinions about retries that you can defend to somebody who ' +
  'disagrees with them.'

describe('RoadmapButton', () => {
  it('should show nothing before an arc has been written', () => {
    // The narrative is written by a background job after the plan is
    // accepted, so its absence is "not yet" rather than a failure.
    // An icon opening an empty modal is worse than no icon.
    arc.narrative = null
    render(<RoadmapButton projectId="p1" manager={ADAEZE} />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('should keep the arc off the page until it is asked for', () => {
    arc.narrative = LONG
    render(<RoadmapButton projectId="p1" manager={ADAEZE} />)

    expect(screen.getByRole('button', { name: /the road ahead/i })).toBeInTheDocument()
    expect(screen.queryByText(LONG)).not.toBeInTheDocument()
  })

  it('should give the whole narrative, not the preview', async () => {
    // The reason to truncate it was the space it took on the page, and
    // in here there is no page to protect.
    arc.narrative = LONG
    render(<RoadmapButton projectId="p1" manager={ADAEZE} />)

    fireEvent.click(screen.getByRole('button', { name: /the road ahead/i }))

    expect(await screen.findByText(LONG)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /read more/i })).not.toBeInTheDocument()
  })

  it('should say whose view of the arc it is', async () => {
    arc.narrative = LONG
    render(<RoadmapButton projectId="p1" manager={ADAEZE} />)

    fireEvent.click(screen.getByRole('button', { name: /the road ahead/i }))

    expect(await screen.findByText(/how adaeze sees your arc/i)).toBeInTheDocument()
  })

  it('should cope with no manager on the project', async () => {
    arc.narrative = LONG
    render(<RoadmapButton projectId="p1" manager={null} />)

    fireEvent.click(screen.getByRole('button', { name: /the road ahead/i }))

    expect(await screen.findByText(/how your em sees your arc/i)).toBeInTheDocument()
  })
})
