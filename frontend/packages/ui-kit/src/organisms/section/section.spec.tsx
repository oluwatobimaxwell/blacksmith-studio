import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Section } from './section'

describe('Section', () => {
  it('should render the title and description', () => {
    render(
      <Section title="Members" description="People who can access this">
        Body content
      </Section>,
    )
    expect(screen.getByText('Members')).toBeInTheDocument()
    expect(screen.getByText('People who can access this')).toBeInTheDocument()
  })

  it('should render the actions slot when provided', () => {
    render(
      <Section title="X" actions={<button type="button">Invite</button>}>
        Body
      </Section>,
    )
    expect(screen.getByRole('button', { name: 'Invite' })).toBeInTheDocument()
  })

  it('should render the children as the body', () => {
    render(<Section title="X">Sole body</Section>)
    expect(screen.getByText('Sole body')).toBeInTheDocument()
  })

  it('should render minimally without title (children only)', () => {
    render(<Section>Just children</Section>)
    expect(screen.getByText('Just children')).toBeInTheDocument()
  })

  it('should render as a section element', () => {
    const { container } = render(<Section title="X">Body</Section>)
    expect(container.querySelector('section')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(
      <Section title="Snap" description="d">
        Body
      </Section>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
