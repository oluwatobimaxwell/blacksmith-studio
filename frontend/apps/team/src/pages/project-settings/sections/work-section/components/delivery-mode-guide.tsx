import { HStack, VStack } from '@chakra-ui/react'
import { Dialog, Divider, Heading, IconTile, Text } from '@blacksmith/ui-kit'
import { DELIVERY_MODES } from '../utils'

interface Props {
  isOpen: boolean
  onClose: () => void
}

/** Both ways a project can run, explained side by side, before anybody switches. */
export function DeliveryModeGuide({ isOpen, onClose }: Props) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title="Sprints and Flow"
      description="Two ways to run the work. A project runs one at a time, and can switch whenever it likes."
    >
      <VStack align="stretch" spacing="lg" divider={<Divider />} pb="md">
        {Object.values(DELIVERY_MODES).map(({ mode, title, icon, description, points }) => (
          <VStack key={mode} align="stretch" spacing="sm">
            <HStack spacing="sm">
              <IconTile icon={icon} color="brand" size="sm" />
              <Heading size="sm">{title}</Heading>
            </HStack>
            <Text variant="muted" fontSize="sm">
              {description}
            </Text>
            <VStack as="ul" align="stretch" spacing="xs" pl="lg" listStyleType="disc">
              {points.map((point) => (
                <Text as="li" key={point} fontSize="sm" color="ink">
                  {point}
                </Text>
              ))}
            </VStack>
          </VStack>
        ))}
      </VStack>
    </Dialog>
  )
}
