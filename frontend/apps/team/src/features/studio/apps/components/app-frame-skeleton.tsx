import { HStack, VStack } from '@chakra-ui/react'
import { Skeleton, Text } from '@ui-kit/atoms'
import { artifactMotion } from '@/features/docs/utils/artifact-motion'
import { AppMark } from '@/shared/components/app-mark'
import type { AppIdentity } from '../utils/app-identity'

interface Props {
  /** The app opening, shown by its mark and name; none while the project's apps load. */
  app?: AppIdentity | null
}

/** An app's tab while its screen loads: the app itself, by its mark and name, over the shape most screens open in. It
 *  waits a beat before showing, so a screen that loads at once never flashes it. */
export function AppFrameSkeleton({ app = null }: Props) {
  return (
    <VStack
      align="stretch"
      spacing="xl"
      p="lg"
      w="full"
      h="full"
      aria-busy="true"
      aria-label={app ? `Opening ${app.name}` : 'Opening the app'}
      animation={artifactMotion.appearLate}
      sx={{ '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }}
    >
      <HStack spacing="sm">
        {app ? (
          <>
            <AppMark icon={app.icon} logoUrl={app.logoUrl} size="sm" />
            <Text variant="muted" fontSize="sm">
              Opening {app.name}
            </Text>
          </>
        ) : (
          <>
            <Skeleton boxSize="28px" borderRadius="sm" />
            <Skeleton h="12px" w="120px" borderRadius="md" />
          </>
        )}
      </HStack>
      <VStack align="stretch" spacing="sm">
        <Skeleton h="18px" w="32%" borderRadius="md" />
        <Skeleton h="12px" w="52%" borderRadius="md" />
      </VStack>
      <HStack spacing="sm">
        {[84, 100, 92, 116].map((width) => (
          <Skeleton key={width} h="28px" w={`${width}px`} borderRadius="lg" />
        ))}
      </HStack>
      <VStack align="stretch" spacing="sm">
        <Skeleton h="96px" borderRadius="xl" />
        <Skeleton h="12px" w="70%" borderRadius="md" />
        <Skeleton h="12px" w="58%" borderRadius="md" />
      </VStack>
    </VStack>
  )
}
