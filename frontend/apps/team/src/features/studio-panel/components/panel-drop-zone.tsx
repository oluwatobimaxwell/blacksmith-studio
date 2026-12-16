import type { DragEvent, ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { PANEL_DROP_ATTRIBUTE } from '../utils/panel-drop-point'

/** One kind of thing the panel takes when it is dropped on it. */
export interface PanelDrop {
  isOver: boolean
  /** Left out where the person may not drop it here. */
  handlers?: {
    onDragOver: (event: DragEvent) => void
    onDragLeave: (event: DragEvent) => void
    onDrop: (event: DragEvent) => void
  }
}

interface Props {
  drop: PanelDrop
  /** Over the panel while one is held over it: "Drop to start work on it". */
  label: string
  children: ReactNode
}

/** Where something is dropped on the panel: outlined while one is held over it, over the confirmation of a ticket
 *  dropped already too, as another dropped there takes its place. */
export function PanelDropZone({ drop, label, children }: Props) {
  return (
    <Box
      position="relative"
      h="full"
      minH={0}
      display="flex"
      flexDirection="column"
      {...{ [PANEL_DROP_ATTRIBUTE]: '' }}
      {...drop.handlers}
    >
      {children}
      {drop.isOver && (
        <Flex
          position="absolute"
          inset={0}
          zIndex={4}
          align="center"
          justify="center"
          direction="column"
          gap="sm"
          bg="surface.paper"
          opacity={0.96}
          border="2px dashed"
          borderColor="accent"
          borderRadius="md"
          pointerEvents="none"
        >
          <Text fontSize="13px" fontWeight={600} color="ink" textAlign="center" px="md">
            {label}
          </Text>
        </Flex>
      )}
    </Box>
  )
}
