import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, within } from '@blacksmith/test-utils'
import { DocumentEditor } from '../document-editor'
import { DocumentSection } from '../components/document-section'
import { useDocumentSections } from '../hooks/use-document-sections'
import type { DocumentPresence, DocumentSaveState } from '../types'

const OUTLINE = [
  { id: 'goal', label: 'Goal', isComplete: true },
  { id: 'tasks', label: 'Tasks', hint: 3, hasError: true },
]

function Doc({
  status = 'saved',
  onSave,
  presence,
}: {
  status?: DocumentSaveState
  onSave?: () => void
  presence?: DocumentPresence
}) {
  const sections = useDocumentSections()
  return (
    <DocumentEditor
      sections={sections}
      eyebrow="Sprints"
      name="Payments"
      outline={OUTLINE}
      status={status}
      onSave={onSave}
      presence={presence}
      actions={<button type="button">Commit</button>}
    >
      <DocumentSection id="goal" title="Goal" description="What it delivers">
        Goal body
      </DocumentSection>
      <DocumentSection id="tasks" title="Tasks">
        Tasks body
      </DocumentSection>
    </DocumentEditor>
  )
}

describe('DocumentEditor', () => {
  it('should lay the sections out as one page under a title bar naming the document', () => {
    render(<Doc />)

    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Sprints/Payments')
    expect(screen.getByRole('heading', { level: 2, name: 'Goal' })).toBeInTheDocument()
    expect(screen.getByText('Tasks body')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Commit' })).toBeInTheDocument()
  })

  it('should mark in the contents which sections are written and which need fixing', () => {
    render(<Doc />)

    // The rail stands beside the page from the large breakpoint; jsdom matches none, so it is there but hidden.
    expect(screen.getByRole('navigation', { name: 'Sections', hidden: true })).toBeInTheDocument()
    expect(screen.getByLabelText('Written')).toBeInTheDocument()
    expect(screen.getByLabelText('Needs fixing')).toBeInTheDocument()
  })

  it('should say whether the document is saved', () => {
    render(<Doc status="unsaved" />)

    expect(screen.getByRole('status')).toHaveTextContent('Unsaved changes')
  })

  it('should save on the keyboard shortcut', async () => {
    const onSave = vi.fn()
    render(<Doc onSave={onSave} />)

    await userEvent.keyboard('{Control>}s{/Control}')

    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('should mark a section as the one being read when it is chosen in the contents', async () => {
    Element.prototype.scrollTo = vi.fn()
    render(<Doc />)

    await userEvent.click(screen.getByRole('button', { name: /Tasks/, hidden: true }))

    expect(screen.getByRole('button', { name: /Tasks/, hidden: true })).toHaveAttribute('aria-current', 'location')
    expect(Element.prototype.scrollTo).toHaveBeenCalled()
  })

  it('should mark the section someone else is writing in, and only that one', () => {
    render(<Doc presence={{ sectionId: 'tasks', label: 'Adaeze is writing…' }} />)

    const tasks = screen.getByRole('region', { name: 'Tasks' })
    expect(within(tasks).getByText('Adaeze is writing…')).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Goal' })).queryByText('Adaeze is writing…'),
    ).not.toBeInTheDocument()
  })
})
