import { ArrowRightLeft } from 'lucide-react'
import { Flex } from '@blacksmith/ui-kit'

/** Lit by the trigger it sits on: hovered, or its menu open. */
const LIT = { color: 'ink', borderColor: 'border' }

/** On the corner of the rail's project mark, saying it switches project: two arrows that turn half round when the mark
 *  is hovered, and stay lit while its menu is open. Sits in a trigger with `role="group"`. */
export function SwitchBadge() {
  return (
    <Flex
      aria-hidden
      position="absolute"
      right="-3px"
      bottom="-3px"
      align="center"
      justify="center"
      w="16px"
      h="16px"
      borderRadius="full"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface.canvas"
      color="ink.faint"
      pointerEvents="none"
      transition="transform 0.24s cubic-bezier(0.2, 0, 0, 1), color 0.14s ease, border-color 0.14s ease"
      _groupHover={{ ...LIT, transform: 'rotate(180deg)' }}
      sx={{ '[role=group][aria-expanded=true] &': LIT }}
    >
      <ArrowRightLeft size={9} strokeWidth={2.25} />
    </Flex>
  )
}
