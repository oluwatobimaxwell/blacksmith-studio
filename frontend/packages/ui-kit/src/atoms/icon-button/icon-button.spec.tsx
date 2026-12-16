import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Button } from '../button'
import { IconButton } from './icon-button'

describe('IconButton', () => {
  it.each([
    ['xs', '28px'],
    ['sm', '32px'],
    ['md', '40px'],
    ['lg', '48px'],
  ] as const)('should be square at %s, as tall as a text button of that size (%s)', (size, side) => {
    render(
      <>
        <IconButton aria-label="Add a row" icon={<span>+</span>} size={size} />
        <Button size={size}>Add</Button>
      </>,
    )

    const icon = getComputedStyle(screen.getByRole('button', { name: 'Add a row' }))
    const text = getComputedStyle(screen.getByRole('button', { name: 'Add' }))
    expect([icon.width, icon.height]).toEqual([side, side])
    expect(text.height).toBe(side)
  })
})
