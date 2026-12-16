import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { StudioDraftRow } from '@blacksmith/api'
import { DraftsSection } from '../drafts-section'

const DRAFT: StudioDraftRow = {
  id: 'd-1',
  number: 4,
  name: 'Sprint 4',
  goal: '',
  status: 'draft',
  task_count: 1,
  updated_at: '2026-09-29T10:00:00Z',
}

describe('DraftsSection', () => {
  it('should list each draft with a way back into its plan', () => {
    render(<DraftsSection drafts={[DRAFT]} />)

    expect(screen.getByRole('link', { name: 'Sprint 4' })).toHaveAttribute(
      'href',
      expect.stringContaining('/sprint-studio/d-1'),
    )
    expect(screen.getByText('No goal yet')).toBeInTheDocument()
    expect(screen.getByText('1 task')).toBeInTheDocument()
  })

  it('should render nothing when nothing is being planned', () => {
    render(<DraftsSection drafts={[]} />)

    expect(screen.queryByText('Drafts')).not.toBeInTheDocument()
  })
})
