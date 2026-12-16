import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { SprintDocumentActions } from '../components/sprint-document-actions'
import type { SprintDocument } from '../hooks/use-sprint-document'

function sprintWith(overrides: Partial<SprintDocument> = {}): SprintDocument {
  return {
    editable: true,
    isDraft: true,
    commitBlocker: null,
    saving: {
      save: vi.fn(),
      commit: vi.fn(),
      discard: vi.fn(),
      isBusy: false,
      isSaving: false,
      isCommitting: false,
      isDiscarding: false,
    },
    ...overrides,
  } as unknown as SprintDocument
}

describe('SprintDocumentActions', () => {
  it('should offer a draft to be saved, committed or discarded', () => {
    render(<SprintDocumentActions sprint={sprintWith()} />)

    expect(screen.getByRole('button', { name: 'Save draft' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Commit sprint' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Discard' })).toBeInTheDocument()
  })

  it('should hold a draft back from committing until nothing blocks it', () => {
    render(
      <SprintDocumentActions sprint={sprintWith({ commitBlocker: 'Give the sprint a goal before committing it.' })} />,
    )

    expect(screen.getByRole('button', { name: 'Commit sprint' })).toBeDisabled()
  })

  it('should save a committed sprint, with nothing to commit or discard', () => {
    render(<SprintDocumentActions sprint={sprintWith({ isDraft: false })} />)

    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Commit|Discard|Save draft/ })).not.toBeInTheDocument()
  })

  it('should offer no save to someone who cannot change the sprint', () => {
    render(<SprintDocumentActions sprint={sprintWith({ editable: false })} />)

    expect(screen.queryByRole('button', { name: /Save|Commit|Discard/ })).not.toBeInTheDocument()
  })
})
