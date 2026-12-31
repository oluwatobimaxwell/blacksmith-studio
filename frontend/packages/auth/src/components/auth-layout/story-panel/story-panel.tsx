import { Box, Fade, SlideFade } from '@chakra-ui/react'
import { useLoopingIndex } from '@blacksmith/common/hooks'
import { PathFlow, playMs } from '@blacksmith/common/path-flow'
import { BlueprintBackdrop, Flex, Heading, LiveDot, Text } from '@ui-kit/atoms'
import type { PanelStory } from '../panel-story'
import { ShowcaseNav } from '../showcase-panel/showcase-nav'

/**
 * The picture panel: each story told as a flow that walks itself, under
 * what it means. With several, one plays through and the next takes over,
 * round and round, and the arrows and dots move between them by hand.
 */
export function StoryPanel({ stories }: { stories: PanelStory[] }) {
  const { index, next, prev, goTo } = useLoopingIndex(stories.length)
  const story = stories[index]!

  return (
    // Dark in either colour mode: the kit's tokens inside take their dark
    // values, so the grid, the cards and the text all match the panel.
    <Flex direction="column" h="full" p={{ lg: 'lg', xl: 'xl' }} gap="lg" position="relative" data-theme="dark">
      {/* The kit's grid, left plain: no fade, no glow. */}
      <BlueprintBackdrop borderRadius="lg" fadeMask="none" />

      <Flex align="center" justify="space-between" gap="md" position="relative">
        <Flex align="center" gap="sm">
          <LiveDot intent="success" pulse onDark />
          <Fade key={index} in>
            <Text variant="eyebrow" color="ink.muted">
              {story.eyebrow}
            </Text>
          </Fade>
        </Flex>
        <ShowcaseNav
          count={stories.length}
          index={index}
          onPrev={prev}
          onNext={next}
          onSelect={goTo}
          progressMs={playMs(story.graph.walks)}
          itemLabel="story"
        />
      </Flex>

      {/* Keyed by story, so a new one starts its walk from the top and
          frames itself afresh. */}
      <Box key={index} position="relative" flex={1} minH={0} display="flex" flexDirection="column" gap="lg">
        <Box position="relative" flex={1} minH={0}>
          <PathFlow graph={story.graph} onPlayEnd={stories.length > 1 ? next : undefined} />
        </Box>
        <SlideFade in offsetY="8px">
          <Flex direction="column" gap="xs" maxW="480px">
            <Heading as="p" size="lg" color="ink" lineHeight="short">
              {story.headline}
            </Heading>
            <Text color="ink.muted">{story.body}</Text>
          </Flex>
        </SlideFade>
      </Box>
    </Flex>
  )
}
