import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { ToolLines } from '../components/tool-lines'
import { buildTimeline } from '../utils/build-timeline'
import { type TurnItem } from '../utils/timeline-types'
import { toolStepOf } from '../utils/turn-blocks'
import { run } from '../../__tests__/fixtures'

const steps = Array.from({ length: 8 }, (_, at) =>
  toolStepOf('a', { seq: at + 1, line: `reading \`file${at + 1}.py\`` }),
)
const block = { type: 'work' as const, id: 'a:1', steps }
const turn = buildTimeline({ runs: [run('a')], messages: [], typing: {} })[0] as TurnItem

describe('ToolLines', () => {
  it('should fold a finished run behind what it did, the calls a click away', async () => {
    render(<ToolLines turn={turn} block={block} isLive={false} selectedId={null} onSelect={vi.fn()} />)

    expect(screen.queryByText('file1.py')).not.toBeInTheDocument()
    expect(screen.queryByText('file8.py')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Read 8 files' }))

    expect(screen.getByText('file1.py')).toBeInTheDocument()
    expect(screen.getByText('file8.py')).toBeInTheDocument()
  })

  it('should say the call under way on the fold while the work runs', () => {
    render(<ToolLines turn={turn} block={block} isLive selectedId={null} onSelect={vi.fn()} />)

    expect(screen.getByRole('button', { name: /file8\.py/ })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('file1.py')).not.toBeInTheDocument()
  })

  it('should fold a single call behind what it did', () => {
    render(
      <ToolLines
        turn={turn}
        block={{ ...block, steps: steps.slice(0, 1) }}
        isLive={false}
        selectedId={null}
        onSelect={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: /file1\.py/ })).toHaveAttribute('aria-expanded', 'false')
  })
})
