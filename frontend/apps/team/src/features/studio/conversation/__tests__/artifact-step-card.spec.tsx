import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { parseArtifactStep, type ArtifactStep } from '@blacksmith/common'
import { sessionTarget } from '@/api/hooks/chat'
import { OpenArtifactContext } from '../../composer/components/open-artifact-context'
import { AnsweredArtifactStep } from '../components/artifact-step/answered-artifact-step'
import { withStep } from '../utils/turn-blocks'

const ID = '629f6378-237a-4d3c-9999-ac350a6fe2e5'
const { answer } = vi.hoisted(() => ({ answer: { text: '', isWaiting: false } }))

vi.mock('../hooks/use-tool-answer', () => ({ useToolAnswer: () => answer }))
vi.mock('@blacksmith/common/queries/project-docs', async (actual) => ({
  ...(await actual<object>()),
  useProjectDoc: (docId?: string) => ({ data: docId ? { id: docId, title: 'Booking rules' } : undefined }),
}))

const chat = {
  projectId: 'p1',
  target: sessionTarget('p1', 's1'),
  branch: 'feat/pay',
  environments: [],
  openPreviews: vi.fn(),
  openGoLive: vi.fn(),
}
const written: ArtifactStep = { tool: 'write_document', title: 'Booking rules', documentId: '' }

function card(step = written, open = vi.fn()) {
  render(
    <OpenArtifactContext.Provider value={open}>
      <AnsweredArtifactStep chat={chat} runId="r1" callRef="tu-1" step={step} isRunLive={false} />
    </OpenArtifactContext.Provider>,
  )
  return open
}

describe('AnsweredArtifactStep', () => {
  it('should show the artifact written and open it in the Artifacts tab', async () => {
    Object.assign(answer, { text: `Added Booking rules (${ID}) to Docs.`, isWaiting: false })
    const open = card()

    expect(screen.getByText('Wrote an artifact')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Open Booking rules' }))
    expect(open).toHaveBeenCalledWith(`doc:${ID}`)
  })

  it('should say it is writing until the call answers', () => {
    Object.assign(answer, { text: '', isWaiting: true })
    card()

    expect(screen.getByText('Writing…')).toBeInTheDocument()
  })

  it('should name the artifact a change was to', () => {
    Object.assign(answer, { text: `Saved Booking rules (${ID}).`, isWaiting: false })
    card({ tool: 'update_document', title: '', documentId: ID })

    expect(screen.getByText('Changed an artifact')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open Booking rules' })).toBeInTheDocument()
  })

  it('should name the page a change was to', () => {
    Object.assign(answer, { text: `Saved Booking rules (${ID}).`, isWaiting: false })
    card({ tool: 'write_page', title: '', documentId: ID })

    expect(screen.getByText('Changed an artifact')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open Booking rules' })).toBeInTheDocument()
  })

  it('should say why when nothing was saved', () => {
    Object.assign(answer, { text: 'A doc needs a title and a body.', isWaiting: false })
    card()

    expect(screen.getByText('A doc needs a title and a body.')).toBeInTheDocument()
  })
})

describe('an artifact step in a turn', () => {
  it('should become a card of its own, never a line of the work', () => {
    const line = JSON.stringify({ tool: 'write_document', title: 'Booking rules', document_id: '' })

    expect(parseArtifactStep(line)).toEqual(written)
    expect(withStep([], 'r1', { seq: 3, line, kind: 'artefact', ref: 'tu-1' })).toEqual([
      { type: 'artifact', id: 'r1:3', runId: 'r1', ref: 'tu-1', step: written },
    ])
  })
})
