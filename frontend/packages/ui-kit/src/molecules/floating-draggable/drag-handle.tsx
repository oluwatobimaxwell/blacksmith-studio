import { Flex } from '@chakra-ui/react'
import { GripVertical } from 'lucide-react'
import { useContext } from 'react'
import { FloatingDragContext } from './floating-draggable-context'

/** Where a `FloatingDraggable` is picked up: a grip, so the rest of what floats stays plain to click. */
export function DragHandle({ label = 'Move' }: { label?: string }) {
  const drag = useContext(FloatingDragContext)
  if (!drag) return null
  return (
    <Flex
      role="button"
      aria-label={label}
      tabIndex={-1}
      align="center"
      justify="center"
      alignSelf="stretch"
      px="2px"
      color="ink.faint"
      cursor={drag.isDragging ? 'grabbing' : 'grab'}
      userSelect="none"
      sx={{ touchAction: 'none' }}
      _hover={{ color: 'ink.muted' }}
      {...drag.handlers}
    >
      <GripVertical size={14} aria-hidden />
    </Flex>
  )
}
