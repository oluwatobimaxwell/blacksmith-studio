import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { WorkingAvatar } from './working-avatar'

describe('WorkingAvatar', () => {
  it('should announce the person and what they are doing', () => {
    // The ring is the only thing saying the work is live, and a ring
    // says nothing to a screen reader.
    render(<WorkingAvatar name="Adaeze" />)

    expect(screen.getByRole('img', { name: 'Adaeze, working' })).toBeInTheDocument()
  })

  it('should take a caller-written label over the default', () => {
    render(<WorkingAvatar name="Lars" label="Lars is reviewing" />)

    expect(screen.getByRole('img', { name: 'Lars is reviewing' })).toBeInTheDocument()
  })

  it('should drop the claim once the work has landed', () => {
    render(<WorkingAvatar name="Adaeze" isWorking={false} />)

    expect(screen.getByRole('img', { name: 'Adaeze' })).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /working/i })).not.toBeInTheDocument()
  })

  it('should still show a face with no image to show', () => {
    // Initials, which is why the name has to be a real one — see the
    // prop's own note.
    render(<WorkingAvatar name="Adaeze" />)

    expect(screen.getByText('A')).toBeInTheDocument()
  })
})
