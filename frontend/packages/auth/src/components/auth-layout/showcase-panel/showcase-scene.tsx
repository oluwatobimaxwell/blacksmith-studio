import { Box, Flex, useColorModeValue } from '@chakra-ui/react'
import type { ShowcaseSlide } from './showcase-slide'
import { cardWidth } from './utils/card-width'
import { rise } from './utils/rise'
import { WINDOW_GHOST } from './utils/window-ghost'

interface ShowcaseSceneProps {
  slide: ShowcaseSlide
  isCurrent: boolean
  /** The first scene loads with the page; the rest wait until they are near. */
  isFirst: boolean
}

/**
 * One scene, with one thing to look at: the moment it is about, a card
 * held in the middle of the stage. Behind it the Studio window it comes
 * from is only a faint ground, faded back and dissolving downwards, so it
 * says "this is the app" without asking to be read. Scenes lie on one
 * another and cross-fade, so changing them never moves the page.
 */
export function ShowcaseScene({ slide, isCurrent, isFirst }: ShowcaseSceneProps) {
  const windowSrc = useColorModeValue(slide.window.light, slide.window.dark)
  const detailSrc = useColorModeValue(slide.detail.light, slide.detail.dark)
  const ghostOpacity = useColorModeValue(WINDOW_GHOST.light, WINDOW_GHOST.dark)
  const loading = isFirst ? 'eager' : 'lazy'

  return (
    <Box position="absolute" inset={0} aria-hidden={!isCurrent} pointerEvents="none">
      <Box position="absolute" top="lg" left="10%" w="120%" sx={rise(isCurrent, '12px', 0)}>
        <Box
          borderTopLeftRadius="lg"
          overflow="hidden"
          opacity={ghostOpacity}
          sx={{ maskImage: WINDOW_GHOST.mask, WebkitMaskImage: WINDOW_GHOST.mask }}
        >
          <Box
            as="img"
            src={windowSrc}
            alt={isCurrent ? slide.alt : ''}
            loading={loading}
            decoding="async"
            draggable={false}
            display="block"
            w="full"
          />
        </Box>
      </Box>
      <Flex position="absolute" inset={0} align="center" justify="center" px="lg">
        <Box
          w={cardWidth(slide.detail.pixelWidth)}
          maxW="full"
          borderRadius="md"
          overflow="hidden"
          shadow="float"
          bg="surface.canvas"
          sx={rise(isCurrent, '20px', 150)}
        >
          <Box
            as="img"
            src={detailSrc}
            alt=""
            loading={loading}
            decoding="async"
            draggable={false}
            display="block"
            w="full"
          />
        </Box>
      </Flex>
    </Box>
  )
}
