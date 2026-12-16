import { SimpleGrid } from '@chakra-ui/react'
import {
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  gradients,
} from '@blacksmith/ui-kit'
import type { ShortcutGroup } from './shortcut-group'
import { ShortcutGroupList } from './shortcut-group-list'

interface ShortcutsModalProps {
  isOpen: boolean
  onClose: () => void
  groups: ShortcutGroup[]
  /** Side by side on a wide screen, for a long sheet. */
  columns?: number
  size?: string
}

/** A cheat sheet of keyboard shortcuts, grouped under headings. */
export function ShortcutsModal({ isOpen, onClose, groups, columns = 1, size = 'lg' }: ShortcutsModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size={size} isCentered scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent
        position="relative"
        overflow="hidden"
        _before={{
          content: '""',
          position: 'absolute',
          top: '-60px',
          right: '-60px',
          width: '220px',
          height: '220px',
          background: gradients.cardGlowLightFaint,
          pointerEvents: 'none',
        }}
      >
        <ModalHeader>Keyboard shortcuts</ModalHeader>
        <ModalCloseButton />
        <ModalBody pb="lg">
          <SimpleGrid columns={{ base: 1, md: columns }} columnGap="xl">
            {groups.map((group) => (
              <ShortcutGroupList key={group.title} group={group} />
            ))}
          </SimpleGrid>
        </ModalBody>
      </ModalContent>
    </Modal>
  )
}
