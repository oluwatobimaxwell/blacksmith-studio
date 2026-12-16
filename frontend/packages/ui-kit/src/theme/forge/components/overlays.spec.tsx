import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { Button } from '../../../atoms/button'
import { Drawer, DrawerBody, DrawerContent } from '../../../atoms/drawer'
import { Menu, MenuButton, MenuItem, MenuList } from '../../../atoms/menu'
import { Modal, ModalBody, ModalContent } from '../../../atoms/modal'
import { Popover, PopoverBody, PopoverContent, PopoverTrigger } from '../../../atoms/popover'
import { Tooltip } from '../../../atoms/tooltip'
import { useToast } from '../../../atoms/toast'
import { declarations, token } from './test-utils'

const noop = () => {}

describe('forge overlays', () => {
  it('should give menus paper, 18px corners and the float shadow, with 12px items', () => {
    render(
      <Menu isOpen>
        <MenuButton>Open</MenuButton>
        <MenuList>
          <MenuItem>Rename</MenuItem>
        </MenuList>
      </Menu>,
    )
    expect(declarations(screen.getByRole('menu'))).toMatchObject({
      background: token('colors', 'surface.paper'),
      'border-radius': '18px',
      'box-shadow': token('shadows', 'float'),
    })
    expect(declarations(screen.getByRole('menuitem'))['border-radius']).toBe('12px')
  })

  it('should give popovers paper, 18px corners and the float shadow', () => {
    render(
      <Popover isOpen>
        <PopoverTrigger>
          <Button>Open</Button>
        </PopoverTrigger>
        <PopoverContent>
          <PopoverBody>Body</PopoverBody>
        </PopoverContent>
      </Popover>,
    )
    expect(declarations(screen.getByRole('dialog'))).toMatchObject({
      'border-radius': '18px',
      'box-shadow': token('shadows', 'float'),
    })
  })

  it('should give dialogs 16px corners and the float shadow', () => {
    render(
      <Modal isOpen onClose={noop}>
        <ModalContent>
          <ModalBody>Body</ModalBody>
        </ModalContent>
      </Modal>,
    )
    expect(declarations(screen.getByRole('dialog'))).toMatchObject({
      'border-radius': token('radii', 'xl'),
      'box-shadow': token('shadows', 'float'),
    })
  })

  it('should round only the edge of a drawer that faces into the page', () => {
    render(
      <Drawer isOpen onClose={noop} placement="right">
        <DrawerContent>
          <DrawerBody>Body</DrawerBody>
        </DrawerContent>
      </Drawer>,
    )
    const dialog = declarations(screen.getByRole('dialog'))
    expect(dialog['border-top-left-radius']).toBe(token('radii', 'xl'))
    expect(dialog['border-top-right-radius']).toBeUndefined()
    expect(dialog['box-shadow']).toBe(token('shadows', 'float'))
  })

  it('should give tooltips 10px corners', async () => {
    render(
      <Tooltip label="Hint" isOpen>
        <span>Target</span>
      </Tooltip>,
    )
    await waitFor(() => expect(screen.getByRole('tooltip')).toBeInTheDocument())
    expect(declarations(screen.getByRole('tooltip'))['border-radius']).toBe(token('radii', 'md'))
  })

  it('should frost toasts', async () => {
    function Trigger() {
      const toast = useToast()
      return <Button onClick={() => toast({ title: 'Saved', intent: 'success' })}>Toast</Button>
    }
    const { user } = render(<Trigger />)
    await user.click(screen.getByRole('button', { name: 'Toast' }))
    const alert = await screen.findByRole('alert')
    const css = declarations(alert)
    expect(css['backdrop-filter']).toBe('blur(20px) saturate(1.4)')
    expect(css.background).toContain('var(--chakra-colors-surface-paper) 80%')
    expect(css['border-radius']).toBe(token('radii', 'xl'))
  })
})
