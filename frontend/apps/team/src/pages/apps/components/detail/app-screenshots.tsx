import { AspectRatio, Image, SimpleGrid, VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { AppDetail } from '../../utils'

/** What the app looks like, a row of its screenshots with their captions. */
export function AppScreenshots({ shots }: { shots: AppDetail['screenshots'] }) {
  return (
    <SimpleGrid as="section" aria-label="Screenshots" columns={{ base: 1, sm: 2, lg: 3 }} spacing="md">
      {shots.map((shot) => (
        <VStack as="figure" key={shot.url} align="stretch" spacing="xs" m={0}>
          <AspectRatio ratio={16 / 10}>
            <Image
              src={shot.url}
              alt={shot.caption}
              loading="lazy"
              decoding="async"
              borderRadius="lg"
              border="1px solid"
              borderColor="border.subtle"
              objectFit="cover"
            />
          </AspectRatio>
          {shot.caption && (
            <Text as="figcaption" variant="muted" fontSize="12.5px">
              {shot.caption}
            </Text>
          )}
        </VStack>
      ))}
    </SimpleGrid>
  )
}
