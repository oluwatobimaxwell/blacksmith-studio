/**
 * The activity feed: one flat run of entries, newest first.
 *
 * It used to be bucketed by day with every bucket shut, so the
 * commonest question — what happened to this ticket — cost a click
 * per day and arrived in pieces. The dates are on the entries.
 *
 * The tab switch is here because the tabs keep every panel mounted
 * and hide the inactive ones. The feed came back empty from that once:
 * a virtualised list computes no rows while its container measures
 * zero, which is what `display: none` measures. It is a plain list
 * now, but the arrangement that caught it is worth keeping.
 */
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Box } from '@chakra-ui/react'
import { http, HttpResponse } from 'msw'
import { server } from '@/__tests__/mocks/server'
import { ActivityFeed } from '../activity'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function serveEvents(count = 3) {
  server.use(
    http.get(`${API_URL}/api/tasks/:id/activity/`, () =>
      HttpResponse.json({
        count,
        next: null,
        previous: null,
        results: Array.from({ length: count }, (_, i) => ({
          id: `event-${i}`,
          action: 'task_status_changed',
          actor_user: null,
          actor_agent_slug: '',
          actor: { kind: 'user', name: 'Ada', avatar_url: null },
          task_code: 'T-1',
          payload: { from: 'todo', to: 'in_progress' },
          created_at: new Date().toISOString(),
        })),
      }),
    ),
  )
}

/** Two tabs, the inactive one hidden rather than unmounted — the
 *  arrangement `TaskTabs` uses so a half-typed comment survives a
 *  look at something else. */
function Tabs() {
  const [open, setOpen] = useState(true)
  return (
    <>
      <button type="button" onClick={() => setOpen((v) => !v)}>
        toggle
      </button>
      <Box display={open ? 'block' : 'none'}>
        <ActivityFeed taskId="task-1" stageRuns={[]} />
      </Box>
    </>
  )
}

describe('ActivityFeed', () => {
  it('should list every entry it loaded, unbucketed', async () => {
    serveEvents()
    render(<Tabs />)

    expect(await screen.findAllByText('Ada')).toHaveLength(3)
    // Nothing to open first: the day headers are gone with the
    // grouping, so the answer is on screen as soon as it loads.
    expect(screen.queryByText('Today')).not.toBeInTheDocument()
    expect(screen.queryByText('3 events')).not.toBeInTheDocument()
  })

  it('should still be there after the reader looks at another tab', async () => {
    serveEvents()
    const { user } = render(<Tabs />)
    await screen.findAllByText('Ada')

    await user.click(screen.getByRole('button', { name: 'toggle' }))
    await user.click(screen.getByRole('button', { name: 'toggle' }))

    expect(screen.getAllByText('Ada')).toHaveLength(3)
  })
})
