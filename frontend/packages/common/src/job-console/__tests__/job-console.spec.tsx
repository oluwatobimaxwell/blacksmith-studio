/**
 * What a long job is printing.
 *
 * A console rather than named steps: a step called "Writing your
 * starter code" that sits there for three minutes tells a reader
 * nothing a spinner did not. What the CLI prints does.
 */
import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { JobConsole } from '../job-console'

describe('JobConsole', () => {
  it('should show every line the job printed, in order', () => {
    render(<JobConsole lines={['$ blacksmith init tracker', 'added 412 packages']} state="running" />)

    expect(screen.getByText('$ blacksmith init tracker')).toBeInTheDocument()
    expect(screen.getByText('added 412 packages')).toBeInTheDocument()
  })

  it('should wait quietly before anything has been printed', () => {
    render(<JobConsole lines={[]} state="running" emptyLabel="Starting up…" />)

    expect(screen.getByText('Starting up…')).toBeInTheDocument()
  })

  it('should surface why it stopped', () => {
    render(
      <JobConsole lines={['npm ERR! code E404']} state="failed" reason="GitHub would not take the first commit." />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(/would not take the first commit/i)
  })

  it('should not cry failure over a job that finished', () => {
    render(<JobConsole lines={['done']} state="done" reason="ignored" />)

    expect(screen.queryByRole('alert')).toBeNull()
  })
})
