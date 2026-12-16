import { describe, expect, it } from 'vitest'
import { Inbox } from 'lucide-react'
import { render, screen } from '@blacksmith/test-utils'
import { Button } from '../../atoms/button'
import { EmptyState } from './empty-state'

describe('EmptyState', () => {
  it('should render the title and description', () => {
    render(<EmptyState title="No sprints yet" description="Sprints will appear when you start one." />)
    expect(screen.getByText('No sprints yet')).toBeInTheDocument()
    expect(screen.getByText('Sprints will appear when you start one.')).toBeInTheDocument()
  })

  it('should render the icon when provided', () => {
    const { container } = render(<EmptyState icon={<Inbox size={32} />} title="X" description="y" />)
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('should render the action when provided', () => {
    render(<EmptyState title="X" description="y" action={<Button>Start a sprint</Button>} />)
    expect(screen.getByRole('button', { name: 'Start a sprint' })).toBeInTheDocument()
  })

  it('should render minimally with just title', () => {
    render(<EmptyState title="Bare" />)
    expect(screen.getByText('Bare')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<EmptyState title="Snap" description="Body" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
