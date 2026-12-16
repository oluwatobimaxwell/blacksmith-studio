import { Box, Grid, GridItem } from '@chakra-ui/react'
import { Flex, Modal, ModalContent, ModalOverlay } from '@blacksmith/ui-kit'
import { useAuthUser } from '@blacksmith/auth'
import { usePaletteController } from '../hooks'
import { useSearchLauncher } from '../search-provider'
import { PaletteEmpty } from './palette-empty'
import { PaletteFooter } from './palette-footer'
import { PaletteInput } from './palette-input'
import { PaletteLaunchpad } from './palette-launchpad'
import { PalettePreview } from './palette-preview'
import { PaletteProgress } from './palette-progress'
import { PaletteResults } from './palette-results'
import { PaletteTips } from './palette-tips'

/**
 * Federated search, one keystroke away.
 *
 * Top-aligned rather than centred: a centred panel reads as a dialog
 * you have to deal with, and this is a launcher you pass through.
 *
 * The panel is sized by what is in it — an input alone when you open
 * it, as tall as the results need once you type, capped so it never
 * runs off the screen. The tips ride in a card of their own beneath,
 * so the teaching can leave without the panel resizing around it.
 */
export function SearchPalette() {
  const { user } = useAuthUser()
  const { isOpen, query, close, setQuery } = useSearchLauncher()
  const controller = usePaletteController({ isOpen, query, setQuery })

  const isAnswering = controller.hasQuery || controller.isCommanding
  const showList = isAnswering && controller.items.length > 0
  const showEmpty = isAnswering && controller.items.length === 0
  const showLaunchpad = !isAnswering
  // The preview only earns its column once there is something to
  // preview. Commands have nothing to show, and holding it open over
  // them leaves a third of the panel saying nothing.
  const showPreview = showList && controller.rows.length > 0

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
        mt={{ base: '7vh', md: '10vh' }}
        mb="auto"
        mx="md"
        maxW={{ base: 'calc(100vw - 32px)', md: '680px', lg: '900px' }}
        bg="transparent"
        boxShadow="none"
        borderRadius="0"
        border="none"
      >
        <Flex direction="column" gap="sm" minH={0}>
          <Flex direction="column" minH={0} bg="surface.raised" borderRadius="xl" boxShadow="lg" overflow="hidden">
            <PaletteInput controller={controller} isOpen={isOpen} />
            <PaletteProgress isActive={controller.isSearching} />

            <Grid
              templateColumns={showPreview ? { base: '1fr', lg: 'minmax(0, 1fr) 296px' } : '1fr'}
              maxH="min(520px, 58vh)"
              flex={1}
              minH={0}
            >
              <GridItem minW={0} overflowY="auto">
                <Box opacity={controller.isStale ? 0.5 : 1} transition="opacity 0.14s ease">
                  {showList && <PaletteResults controller={controller} groups={controller.groups} />}
                  {showEmpty && <PaletteEmpty controller={controller} />}
                  {showLaunchpad && <PaletteLaunchpad controller={controller} />}
                </Box>
              </GridItem>

              {showPreview && (
                <GridItem display={{ base: 'none', lg: 'block' }} minW={0}>
                  <PalettePreview hit={controller.activeRow} />
                </GridItem>
              )}
            </Grid>

            {/* The keys only mean something once there is a list for
                them to move through. */}
            {showList && <PaletteFooter />}
          </Flex>

          {showLaunchpad && <PaletteTips hasProject={controller.hasProject} onTry={controller.setInput} />}
        </Flex>
      </ModalContent>
    </Modal>
  )
}
