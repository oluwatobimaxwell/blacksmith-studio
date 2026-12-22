import { Box } from '@chakra-ui/react'
import { Flex, Modal, ModalContent, ModalOverlay } from '@blacksmith/ui-kit'
import { useAuthUser } from '@blacksmith/auth'
import { usePaletteController } from '../hooks'
import { useSearchLauncher } from '../search-provider'
import { PaletteEmpty } from './palette-empty'
import { PaletteInput } from './palette-input'
import { PaletteLaunchpad } from './palette-launchpad'
import { PaletteProgress } from './palette-progress'
import { PaletteResults } from './palette-results'

/** Search in one panel: the box, then one list of what it found, grouped by kind. */
export function SearchPalette() {
  const { user } = useAuthUser()
  const { isOpen, query, close, setQuery } = useSearchLauncher()
  const controller = usePaletteController({ isOpen, query, setQuery })

  const isAnswering = controller.hasQuery || controller.isCommanding
  const hasItems = controller.items.length > 0

  if (!user) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      isCentered={false}
      size="xl"
      autoFocus={false}
      scrollBehavior="inside"
      motionPreset="scale"
    >
      <ModalOverlay />
      <ModalContent
        mt={{ base: '7vh', md: '12vh' }}
        mb="auto"
        mx="md"
        maxW={{ base: 'calc(100vw - 32px)', md: '640px' }}
        bg="surface.raised"
        borderRadius="xl"
        boxShadow="lg"
        overflow="hidden"
      >
        <Flex direction="column" minH={0}>
          <PaletteInput controller={controller} isOpen={isOpen} />
          <PaletteProgress isActive={controller.isSearching} />
          <Box
            maxH="min(480px, 60vh)"
            overflowY="auto"
            opacity={controller.isStale ? 0.5 : 1}
            transition="opacity 0.14s ease"
          >
            {isAnswering && hasItems && <PaletteResults controller={controller} />}
            {isAnswering && !hasItems && <PaletteEmpty where={controller.projectName} />}
            {!isAnswering && <PaletteLaunchpad controller={controller} />}
          </Box>
        </Flex>
      </ModalContent>
    </Modal>
  )
}
