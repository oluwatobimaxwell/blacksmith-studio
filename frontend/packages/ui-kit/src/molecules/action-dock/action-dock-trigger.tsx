import { forwardRef, type ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { ChevronDown } from 'lucide-react'
import { Flex, type FlexProps } from '../../atoms/flex'
import { quietFocusRing } from '../../theme/utils/quiet-focus-ring'

interface ActionDockTriggerProps extends Omit<FlexProps, 'children'> {
  icon: ReactNode
  /** Given by the menu that opens from it; the trigger draws its own icon and chevron instead. */
  children?: ReactNode
}

/** A floating-bar button that opens a menu: its icon and a small chevron, as one quiet square. */
export const ActionDockTrigger = forwardRef<HTMLDivElement, ActionDockTriggerProps>(function ActionDockTrigger(
  { icon, children: _menuLabel, ...rest },
  ref,
) {
  return (
    <Flex
      ref={ref}
      role="button"
      tabIndex={0}
      align="center"
      gap="2px"
      h="28px"
      px="6px"
      borderRadius="sm"
      color="ink.muted"
      cursor="pointer"
      transition="background-color 0.12s ease, color 0.12s ease"
      _hover={{ bg: 'surface.subtle', color: 'ink' }}
      _expanded={{ bg: 'surface.subtle', color: 'ink' }}
      _pressed={{ bg: 'surface.subtle', color: 'ink' }}
      _focusVisible={quietFocusRing}
      {...rest}
    >
      {icon}
      <Box color="ink.faint" display="inline-flex">
        <ChevronDown size={11} aria-hidden />
      </Box>
    </Flex>
  )
})
