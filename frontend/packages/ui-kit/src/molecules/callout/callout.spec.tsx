import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Callout } from './callout'

describe('Callout', () => {
  it('should render the children as the main quote', () => {
    render(
      <Callout>
        A palette of <em>quiet authority.</em>
      </Callout>,
    )
    expect(screen.getByText(/quiet authority/)).toBeInTheDocument()
  })

  it('should render the eyebrow when provided', () => {
    render(<Callout eyebrow="The principle">Body</Callout>)
    expect(screen.getByText('The principle')).toBeInTheDocument()
  })

  it('should render the attribution when provided', () => {
    render(<Callout attribution="— On color">Body</Callout>)
    expect(screen.getByText('— On color')).toBeInTheDocument()
  })

  it('should render minimally with just children', () => {
    render(<Callout>Just the quote</Callout>)
    expect(screen.getByText('Just the quote')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(
      <Callout eyebrow="E" attribution="— A">
        Snap
      </Callout>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
