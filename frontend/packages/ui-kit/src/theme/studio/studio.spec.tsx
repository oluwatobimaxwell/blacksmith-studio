import { describe, expect, it } from 'vitest'
import { ChakraProvider } from '@chakra-ui/react'
import { render as mount, screen } from '@testing-library/react'
import { Button } from '../../atoms/button'
import { IconButton } from '../../atoms/icon-button'
import { forgeTheme, studioTheme } from '..'
import { declarations, token } from '../forge/components/test-utils'

const button = (name: string) => declarations(screen.getByRole('button', { name }))

describe('the studio theme', () => {
  it('should draw small buttons 28px tall with small corners, the icon ones square beside them', () => {
    mount(
      <ChakraProvider theme={studioTheme}>
        <Button size="sm">New</Button>
        <IconButton size="sm" aria-label="Filter" icon={<span />} />
      </ChakraProvider>,
    )
    expect(button('New')).toMatchObject({ height: '28px', 'border-radius': token('radii', 'sm') })
    expect(getComputedStyle(screen.getByRole('button', { name: 'Filter' })).width).toBe('28px')
  })

  it('should leave forge, which Experience wears, as it was', () => {
    mount(
      <ChakraProvider theme={forgeTheme}>
        <Button size="sm">New</Button>
      </ChakraProvider>,
    )
    expect(button('New')).toMatchObject({ height: '32px', 'border-radius': token('radii', 'pill') })
  })
})
