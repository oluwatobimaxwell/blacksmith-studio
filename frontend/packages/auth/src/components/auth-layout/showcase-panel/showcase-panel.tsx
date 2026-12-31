import { Box, Fade, useColorModeValue } from '@chakra-ui/react'
import { Flex, Heading, Text } from '@ui-kit/atoms'
import { SHOWCASE_DWELL_MS, useShowcaseRotation } from './hooks/use-showcase-rotation'
import { ShowcaseNav } from './showcase-nav'
import { ShowcaseScene } from './showcase-scene'
import type { ShowcaseSlide } from './showcase-slide'
import { SHOWCASE_BACKDROP } from './utils/showcase-backdrop'

/**
 * The picture panel beside the sign-in form: Studio at work, a scene at a
 * time, each with one thing to look at. The picture comes first and a
 * short, quiet caption after it, so the panel stays calm beside the form.
 */
export function ShowcasePanel({ slides }: { slides: ShowcaseSlide[] }) {
  const { index, next, prev, goTo, isPlaying, hold, release } = useShowcaseRotation(slides.length)
  const backdrop = useColorModeValue(SHOWCASE_BACKDROP.light, SHOWCASE_BACKDROP.dark)
  const slide = slides[index]
  if (!slide) return null

  return (
    <Flex
      as="section"
      aria-roledescription="carousel"
      aria-label="What Studio looks like"
      direction="column"
      h="full"
      bgImage={backdrop}
      onMouseEnter={hold}
      onMouseLeave={release}
      onFocus={hold}
      onBlur={release}
    >
      <Box position="relative" flex={1} overflow="hidden">
        {slides.map((each, at) => (
          <ShowcaseScene key={each.id} slide={each} isCurrent={at === index} isFirst={at === 0} />
        ))}
      </Box>
      <Flex
        align="flex-end"
        justify="space-between"
        gap="lg"
        px={{ lg: 'xl', xl: 'xxl' }}
        pt="lg"
        pb={{ lg: 'xl', xl: 'xxl' }}
      >
        <Fade key={slide.id} in>
          <Box maxW="400px" aria-live={isPlaying ? 'off' : 'polite'}>
            <Heading as="h2" size="md" sx={{ textWrap: 'balance' }}>
              {slide.title}
            </Heading>
            <Text variant="muted" mt="xs" sx={{ textWrap: 'pretty' }}>
              {slide.body}
            </Text>
          </Box>
        </Fade>
        <ShowcaseNav
          count={slides.length}
          index={index}
          onPrev={prev}
          onNext={next}
          onSelect={goTo}
          progressMs={isPlaying ? SHOWCASE_DWELL_MS : undefined}
        />
      </Flex>
    </Flex>
  )
}
