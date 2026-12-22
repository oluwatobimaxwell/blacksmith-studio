import { useState, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { ProjectDocument } from '@blacksmith/api'
import { useOfferDetailsEdit } from '../../hooks/use-offer-details-edit'
import { ArtifactDetailsPane } from '../artifact-details-pane'
import { ArtifactDetailsProvider } from '../artifact-details-provider'

const confirmDelete = vi.hoisted(() => vi.fn())
vi.mock('@blacksmith/common/docs-screen', () => ({
  DocDetailsPanel: ({ heading, actions }: { heading?: ReactNode; actions?: ReactNode }) => (
    <div>
      {heading || <p>The saved heading</p>}
      {actions}
    </div>
  ),
  DocActionDialogs: () => null,
  useDocActions: () => ({
    isFile: false,
    replaceDialog: { onOpen: vi.fn() },
    management: { isDeleting: false, confirmDelete: { onOpen: confirmDelete } },
  }),
}))

const DOC = { id: 'd1', title: 'Sign-up page' } as ProjectDocument

/** Stands in for an editor: it holds the draft and offers it to the panel. */
function Editor() {
  const [draft, setDraft] = useState({ title: 'Sign-up page', summary: 'Where people join.' })
  useOfferDetailsEdit(draft, (part) => setDraft((was) => ({ ...was, ...part })))
  return <p>Draft title: {draft.title}</p>
}

function renderPane({ withEditor = true } = {}) {
  render(
    <ArtifactDetailsProvider>
      {withEditor && <Editor />}
      <ArtifactDetailsPane doc={DOC} onDeleted={vi.fn()} />
    </ArtifactDetailsProvider>,
  )
  return { user: userEvent.setup() }
}

describe('ArtifactDetailsPane', () => {
  it("should edit the title and summary its editor offers, in place of the panel's heading", async () => {
    const { user } = renderPane()

    await user.click(screen.getByRole('button', { name: 'Edit details' }))
    const title = screen.getByRole('textbox', { name: 'Title' })
    await user.clear(title)
    await user.type(title, 'Join page')

    expect(screen.getByText('Draft title: Join page')).toBeInTheDocument()
    expect(screen.queryByText('The saved heading')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByText('The saved heading')).toBeInTheDocument()
  })

  it('should not offer editing for a type whose editor offers nothing, but still offer deleting', async () => {
    const { user } = renderPane({ withEditor: false })

    expect(screen.queryByRole('button', { name: 'Edit details' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    expect(confirmDelete).toHaveBeenCalled()
  })
})
