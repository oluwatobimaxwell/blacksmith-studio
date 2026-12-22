import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { ProjectDocument } from '@blacksmith/api'
import { TestProjectLinks } from '../../../../project-links/test-project-links'
import { DocRow } from '../doc-row'
import { UpcomingDocs } from '../upcoming-docs'

const doc = (over: Partial<ProjectDocument> = {}) =>
  ({
    id: 'd-1',
    title: 'What a count means',
    summary: 'On hand, held and available are three numbers.',
    kind: 'design_note',
    kind_display: 'Design note',
    is_read: true,
    is_upcoming: false,
    sprint: null,
    read_by: [],
    author: { name: 'Maya' },
    created_by: null,
    created_by_agent_slug: 'maya',
    updated_at: new Date(Date.now() - 2 * 86400 * 1000).toISOString(),
    ...over,
  }) as ProjectDocument

function renderRow(over: Partial<ProjectDocument> = {}, isOnPage = false) {
  return render(
    <TestProjectLinks>
      <DocRow doc={doc(over)} isOnPage={isOnPage} />
    </TestProjectLinks>,
  )
}

describe('DocRow', () => {
  it('should open the doc through the app route for it', () => {
    renderRow()

    expect(screen.getByRole('link', { name: 'What a count means' })).toHaveAttribute(
      'href',
      '/w-1/projects/p-1/docs/d-1',
    )
  })

  it('should say what kind of doc it is, who wrote it and when, on one line', () => {
    renderRow()

    expect(screen.getByText('Design note · Maya · updated 2 days ago')).toBeInTheDocument()
  })

  it("should say an uploaded file's type and size in place of its kind", () => {
    renderRow({
      file_url: 'https://files.test/deck.pdf',
      original_name: 'deck.pdf',
      content_type: 'application/pdf',
      size: 558080,
      kind_display: 'Reference',
    })

    expect(screen.getByText('PDF · 545 KB · Maya · updated 2 days ago')).toBeInTheDocument()
  })

  it("should show only when it changed in a page's own list, at the end of one line", () => {
    renderRow({}, true)

    expect(screen.getByText('Updated 2 days ago')).toBeInTheDocument()
    expect(screen.queryByText(/Design note/)).not.toBeInTheDocument()
  })

  it('should leave the summary to the doc page', () => {
    renderRow()

    expect(screen.queryByText(/three numbers/)).not.toBeInTheDocument()
  })

  it('should mark a doc that has not been read, and only then', () => {
    const { unmount } = renderRow({ is_read: false })
    expect(screen.getByRole('img', { name: 'Not read yet' })).toBeInTheDocument()
    unmount()

    renderRow({ is_read: true })
    expect(screen.queryByRole('img', { name: 'Not read yet' })).not.toBeInTheDocument()
  })
})

describe('UpcomingDocs', () => {
  it('should put later sprints reading under one Upcoming heading, each row naming its sprint', () => {
    const sprint = { id: 's-2', number: 2, name: 'Behind the counter' }
    render(
      <TestProjectLinks>
        <UpcomingDocs docs={[doc({ id: 'd-2', title: 'Who holds the keys', is_upcoming: true, sprint })]} />
      </TestProjectLinks>,
    )

    expect(screen.getByText('Upcoming')).toBeInTheDocument()
    expect(screen.getByText('Design note · Maya · For Sprint 2')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Who holds the keys' })).toHaveAttribute(
      'href',
      '/w-1/projects/p-1/docs/d-2',
    )
  })

  it('should show nothing with nothing to come', () => {
    render(
      <TestProjectLinks>
        <UpcomingDocs docs={[]} />
      </TestProjectLinks>,
    )

    expect(screen.queryByText('Upcoming')).not.toBeInTheDocument()
  })
})
