import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Alert } from './alert'

describe('Alert', () => {
  it('should render the title and children', () => {
    render(
      <Alert intent="info" title="Heads up">
        New features rolled out.
      </Alert>,
    )
    expect(screen.getByText('Heads up')).toBeInTheDocument()
    expect(screen.getByText('New features rolled out.')).toBeInTheDocument()
  })

  it('should render with each intent without crashing', () => {
    const intents = ['info', 'success', 'warning', 'danger'] as const
    for (const intent of intents) {
      const { unmount } = render(
        <Alert intent={intent} title={intent}>
          x
        </Alert>,
      )
      expect(screen.getByText(intent)).toBeInTheDocument()
      unmount()
    }
  })

  it('should render an svg icon by default', () => {
    const { container } = render(
      <Alert intent="info" title="Hi">
        x
      </Alert>,
    )
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('should hide the icon when hideIcon is set', () => {
    const { container } = render(
      <Alert intent="info" title="Hi" hideIcon>
        x
      </Alert>,
    )
    expect(container.querySelector('svg')).not.toBeInTheDocument()
  })

  it('should render description without title when title is omitted', () => {
    render(<Alert intent="info">Just a body</Alert>)
    expect(screen.getByText('Just a body')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(
      <Alert intent="success" title="Snap">
        Body
      </Alert>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
