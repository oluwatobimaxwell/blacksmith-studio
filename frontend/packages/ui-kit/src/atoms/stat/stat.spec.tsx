import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Stat, StatArrow, StatHelpText, StatLabel, StatNumber } from './stat'

describe('Stat', () => {
  it('should render label, number, and helper text', () => {
    render(
      <Stat>
        <StatLabel>PRs merged</StatLabel>
        <StatNumber>8</StatNumber>
        <StatHelpText>since last sprint</StatHelpText>
      </Stat>,
    )
    expect(screen.getByText('PRs merged')).toBeInTheDocument()
    expect(screen.getByText('8')).toBeInTheDocument()
    expect(screen.getByText('since last sprint')).toBeInTheDocument()
  })

  it('should render an increase arrow', () => {
    const { container } = render(
      <Stat>
        <StatNumber>1</StatNumber>
        <StatHelpText>
          <StatArrow type="increase" />
          up
        </StatHelpText>
      </Stat>,
    )
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('should render a decrease arrow', () => {
    const { container } = render(
      <Stat>
        <StatNumber>1</StatNumber>
        <StatHelpText>
          <StatArrow type="decrease" />
          down
        </StatHelpText>
      </Stat>,
    )
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('should render number-only when label and helper are omitted', () => {
    render(
      <Stat>
        <StatNumber>42</StatNumber>
      </Stat>,
    )
    expect(screen.getByText('42')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(
      <Stat>
        <StatLabel>Snap</StatLabel>
        <StatNumber>1</StatNumber>
      </Stat>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
