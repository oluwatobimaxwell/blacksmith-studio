import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Drawer as drawerTheme } from '../../theme/components/drawer'
import { semanticTokens } from '../../theme/semantic-tokens'
import {
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
} from './drawer'

function Harness({ isOpen = true, onClose = () => {} }: { isOpen?: boolean; onClose?: () => void }) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} placement="right">
      <DrawerOverlay />
      <DrawerContent>
        <DrawerHeader>Filters</DrawerHeader>
        <DrawerCloseButton />
        <DrawerBody>Drawer body</DrawerBody>
        <DrawerFooter>Drawer footer</DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

describe('Drawer', () => {
  it('should not render content when isOpen is false', () => {
    render(<Harness isOpen={false} />)
    expect(screen.queryByText('Filters')).not.toBeInTheDocument()
  })

  it('should render header, body, and footer when open', () => {
    render(<Harness isOpen />)
    expect(screen.getByText('Filters')).toBeInTheDocument()
    expect(screen.getByText('Drawer body')).toBeInTheDocument()
    expect(screen.getByText('Drawer footer')).toBeInTheDocument()
  })

  it('should expose dialog role', () => {
    render(<Harness isOpen />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('should fire onClose when the close button is clicked', async () => {
    const onClose = vi.fn()
    const { user } = render(<Harness isOpen onClose={onClose} />)
    await user.click(screen.getByRole('button', { name: /close/i }))
    expect(onClose).toHaveBeenCalled()
  })

  it('should keep its text off its own background in both modes', () => {
    // The bug this guards shipped: the dialog was set to
    // `surface.deep`, which is fixed dark in both modes and resolves
    // in light to `slate.900` — the exact value of `ink`. Every
    // drawer rendered its text at 1:1 contrast against its own
    // background, and the snapshot beneath this said nothing about
    // it.
    //
    // Asserted on the tokens rather than on rendered CSS: jsdom does
    // not substitute custom properties, so the values a reader would
    // actually see are only visible here.
    const dialog = (drawerTheme.baseStyle as { dialog: { bg: string } }).dialog
    const bg = dialog.bg
    const surface = semanticTokens.colors[bg as keyof typeof semanticTokens.colors] as {
      default: string
      _dark: string
    }
    const ink = semanticTokens.colors.ink

    expect(surface.default).not.toBe(ink.default)
    expect(surface._dark).not.toBe(ink._dark)
  })

  it('should match snapshot when open', () => {
    const { baseElement } = render(<Harness isOpen />)
    expect(baseElement).toMatchSnapshot()
  })
})
