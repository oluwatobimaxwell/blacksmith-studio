import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Flex } from './flex'

describe('Flex', () => {
  it('should render its children', () => {
    render(
      <Flex>
        <div>One</div>
        <div>Two</div>
      </Flex>,
    )
    expect(screen.getByText('One')).toBeInTheDocument()
    expect(screen.getByText('Two')).toBeInTheDocument()
  })

  it('should render with display: flex', () => {
    const { container } = render(<Flex>x</Flex>)
    expect(container.firstChild).toHaveStyle({ display: 'flex' })
  })

  it('should accept direction prop', () => {
    const { container } = render(<Flex direction="column">x</Flex>)
    expect(container.firstChild).toHaveStyle({ flexDirection: 'column' })
  })

  it('should accept align and justify props', () => {
    const { container } = render(
      <Flex align="center" justify="space-between">
        x
      </Flex>,
    )
    expect(container.firstChild).toHaveStyle({
      alignItems: 'center',
      justifyContent: 'space-between',
    })
  })

  it('should accept gap from the named spacing scale', () => {
    const { container } = render(<Flex gap="md">x</Flex>)
    expect(container.firstChild).toHaveStyle({ gap: 'var(--chakra-space-md)' })
  })

  it('should match snapshot', () => {
    const { container } = render(
      <Flex direction="row" align="center" gap="md">
        Snap
      </Flex>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
