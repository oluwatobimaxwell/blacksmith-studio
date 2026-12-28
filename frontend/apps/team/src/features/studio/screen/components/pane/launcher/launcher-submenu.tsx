import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { useSubmenu } from '../../../hooks/use-submenu'
import { LauncherMenuRow } from './launcher-menu-row'

interface Props {
  icon: ReactNode
  label: string
  children: ReactNode
}

/** A line of the "+" menu that opens a longer list beside it, on hover, focus or a click, as Claude's menus do. */
export function LauncherSubmenu({ icon, label, children }: Props) {
  const submenu = useSubmenu()
  return (
    <Box position="relative" ref={submenu.lineRef} {...submenu.frame}>
      <LauncherMenuRow
        icon={icon}
        label={label}
        end={<ChevronRight size={14} aria-hidden />}
        onClick={submenu.toggle}
        aria-haspopup="menu"
        aria-expanded={submenu.isOpen}
        isActive={submenu.isOpen}
      />
      {submenu.isOpen && (
        <Box
          as="section"
          aria-label={label}
          position="absolute"
          top="-4px"
          {...(submenu.side === 'right' ? { left: 'calc(100% + 6px)' } : { right: 'calc(100% + 6px)' })}
          w={`${submenu.width}px`}
          maxH="min(440px, 70vh)"
          overflowY="auto"
          p="xs"
          // The popover it opens from draws its box with these.
          bg="var(--popper-bg)"
          borderWidth="1px"
          borderColor="inherit"
          borderRadius="md"
          boxShadow="lg"
          zIndex={1}
        >
          {children}
        </Box>
      )}
    </Box>
  )
}
