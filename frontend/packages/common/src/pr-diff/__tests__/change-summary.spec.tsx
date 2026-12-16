/**
 * The line above the diff.
 *
 * A pull request opens as a scroll of unknown length, and this is
 * what answers "is this a typo fix or a rewrite" before the reader
 * has found the bottom. It rides the panel's header, so it is the one
 * part of the change that stays put while the rest moves.
 */
import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import type { TaskPrFile } from '@blacksmith/api'
import { ChangeSummary } from '../change-summary'

function file(over: Partial<TaskPrFile> = {}): TaskPrFile {
  return {
    path: 'src/api/reviews.ts',
    status: 'modified',
    additions: 12,
    deletions: 3,
    patch: '',
    ...over,
  } as TaskPrFile
}

describe('ChangeSummary', () => {
  it('should say how big the change is before any of it', () => {
    render(<ChangeSummary files={[file(), file({ path: 'b.ts' })]} />)

    expect(screen.getByText('2 files')).toBeInTheDocument()
    expect(screen.getByText('+24')).toBeInTheDocument()
    expect(screen.getByText('−6')).toBeInTheDocument()
  })

  it('should count one file as one file', () => {
    render(<ChangeSummary files={[file()]} />)

    expect(screen.getByText('1 file')).toBeInTheDocument()
  })

  it('should not report a side of the change that has none', () => {
    // "+40 −0" reads as a fact about deletions. There were none.
    render(<ChangeSummary files={[file({ deletions: 0 })]} />)

    expect(screen.getByText('+12')).toBeInTheDocument()
    expect(screen.queryByText('−0')).toBeNull()
  })
})
