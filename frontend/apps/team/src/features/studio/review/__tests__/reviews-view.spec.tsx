import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { taskTarget } from '@/api/hooks/chat'
import { ReviewsView } from '../components/reviews-view'
import type { StudioBranch } from '../../utils/studio-branch'

vi.mock('../components/code-review/code-review-panel', () => ({
  CodeReviewPanel: ({ switcher }: { switcher: (end: ReactNode) => ReactNode }) => (
    <>
      {switcher(null)}
      <p>Code comments</p>
    </>
  ),
}))
vi.mock('../../design/components/design-notes/design-notes-panel', () => ({
  DesignNotesPanel: ({ switcher }: { switcher: (end: ReactNode) => ReactNode }) => (
    <>
      {switcher(null)}
      <p>Design notes</p>
    </>
  ),
}))

const work = { target: taskTarget('task-1'), branch: 'feat/x', hasPr: false, base: '' } as unknown as StudioBranch

describe('ReviewsView', () => {
  it('should show the code comments first, and the design notes once Design is picked', async () => {
    render(<ReviewsView work={work} />)
    expect(screen.getByText('Code comments')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('tab', { name: /Design/ }))

    expect(screen.getByText('Design notes')).toBeInTheDocument()
    expect(screen.queryByText('Code comments')).not.toBeInTheDocument()
  })
})
