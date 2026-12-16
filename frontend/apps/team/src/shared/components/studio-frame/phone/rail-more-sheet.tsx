import type { ReactNode } from 'react'
import { Box, VStack } from '@chakra-ui/react'
import { Divider, Drawer, DrawerBody, DrawerContent, DrawerOverlay } from '@blacksmith/ui-kit'
import type { RailEntry } from '../utils'
import { RailMoreRow } from './rail-more-row'

interface Props {
  isOpen: boolean
  onClose: () => void
  /** The pages that did not fit on the bar. */
  entries: readonly RailEntry[]
  /** Over the pages, such as the project to switch from. */
  top?: ReactNode
  /** Under them, such as the account. */
  foot?: ReactNode
}

/** More, on a phone: a sheet up from the foot with the pages the bar had no room for, between what the rail holds at
 *  its head and its foot. */
export function RailMoreSheet({ isOpen, onClose, entries, top, foot }: Props) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} placement="bottom">
      <DrawerOverlay bg="blackAlpha.500" />
      <DrawerContent bg="surface.canvas" borderTopRadius="xl" pb="env(safe-area-inset-bottom)">
        <Box aria-hidden alignSelf="center" w="36px" h="4px" mt="sm" borderRadius="full" bg="ink.faint" opacity={0.5} />
        <DrawerBody display="flex" flexDirection="column" gap="sm" px="sm" pt="md" pb="lg">
          {top}
          {top && entries.length > 0 && <Divider />}
          {entries.length > 0 && (
            <VStack as="nav" aria-label="More pages" align="stretch" spacing="2px">
              {entries.map((entry) => (
                <RailMoreRow key={entry.key} entry={entry} onOpen={onClose} />
              ))}
            </VStack>
          )}
          {foot && <Divider />}
          {foot}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  )
}
