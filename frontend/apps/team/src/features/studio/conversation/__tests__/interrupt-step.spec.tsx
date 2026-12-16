import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { isInterruptText } from '../utils/interrupt-step'
import { withStep } from '../utils/turn-blocks'
import { InterruptedLine } from '../components/interrupted-line'

describe('withStep', () => {
  it('should show where a turn was stopped as its own block, mid-reply or mid-tool', () => {
    const stopped = withStep([], 'r1', { seq: 4, line: '[Request interrupted by user]', kind: 'said' } as never)

    expect(stopped).toEqual([{ type: 'interrupted', id: 'r1:4' }])
    expect(isInterruptText('[Request interrupted by user for tool use]')).toBe(true)
    expect(isInterruptText('The user interrupted me earlier.')).toBe(false)
  })
})

describe('InterruptedLine', () => {
  it('should say the turn stopped here and the next message picks up from it', () => {
    render(<InterruptedLine />)

    expect(screen.getByText('Stopped here')).toBeInTheDocument()
    expect(screen.getByText('Your next message picks up from this point.')).toBeInTheDocument()
  })
})
