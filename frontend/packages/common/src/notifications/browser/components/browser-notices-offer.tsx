import { Alert, Button, Flex, Text } from '@blacksmith/ui-kit'
import { useBrowserNoticesOffer } from '../hooks/use-browser-notices-offer'

interface Props {
  /** A reply is under way. */
  isWorking: boolean
  teammateName: string
}

/** Over the composer, once: turn on browser notifications so leaving the tab does not mean missing the reply. */
export function BrowserNoticesOffer({ isWorking, teammateName }: Props) {
  const offer = useBrowserNoticesOffer(isWorking)
  if (!offer.isShown) return null
  return (
    <Alert intent="info" borderRadius="lg" py="sm">
      <Flex align="center" justify="space-between" gap="md" w="full" wrap="wrap">
        <Text fontSize="13px" color="ink">
          Get a browser notification when {teammateName} needs you or finishes, even from another tab.
        </Text>
        <Flex gap="xs">
          <Button size="xs" variant="subtle" onClick={offer.dismiss}>
            Not now
          </Button>
          <Button size="xs" variant="primary" onClick={offer.turnOn}>
            Turn on
          </Button>
        </Flex>
      </Flex>
    </Alert>
  )
}
