import { Center, VStack } from '@chakra-ui/react'
import { Progress, Skeleton, Text } from '@blacksmith/ui-kit'
import { AppMark } from '@/shared/components/app-mark'
import { enterMotion } from '@/shared/utils/enter-motion'
import { useHeldFor } from '@/shared/hooks/use-held-for'
import type { AppIdentity } from '../utils/app-identity'

/** When a screen that has not come up yet says why it may be slow. */
const SLOW_MS = 8000

interface Props {
  /** The app opening, shown by its mark and name; none while the project's apps load. */
  app?: AppIdentity | null
}

/** An app's tab while its screen loads: the app itself, its mark and name in the middle, over a thin line that moves;
 *  if it runs long, a quiet word on why. It waits a beat before showing, so a screen that loads at once never flashes
 *  it. */
export function AppFrameSkeleton({ app = null }: Props) {
  const isSlow = useHeldFor(true, SLOW_MS)
  return (
    <Center
      w="full"
      h="full"
      aria-busy="true"
      aria-label={app ? `Opening ${app.name}` : 'Opening the app'}
      animation={enterMotion.appearLate}
    >
      <VStack spacing="md" w="200px">
        {app ? (
          <AppMark icon={app.icon} logoUrl={app.logoUrl} size="lg" />
        ) : (
          <Skeleton boxSize="56px" borderRadius="lg" />
        )}
        <VStack spacing="xs" w="full">
          <Text fontSize="sm" color="ink" noOfLines={1} textAlign="center">
            {app ? app.name : 'Opening the app'}
          </Text>
          <Progress isIndeterminate size="xs" w="full" borderRadius="full" aria-label="Opening" />
        </VStack>
        <Text
          fontSize="sm"
          variant="muted"
          textAlign="center"
          opacity={isSlow ? 1 : 0}
          transition="opacity 300ms ease"
          aria-live="polite"
        >
          {isSlow ? 'Still starting. Its server may be waking up.' : ' '}
        </Text>
      </VStack>
    </Center>
  )
}
