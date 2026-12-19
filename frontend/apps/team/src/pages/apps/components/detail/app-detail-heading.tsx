import { HStack } from '@chakra-ui/react'
import { ChevronRight } from 'lucide-react'
import { Button, Text } from '@blacksmith/ui-kit'

/** The detail page's bar: the way back to Apps, then the app's name. */
export function AppDetailHeading({ name, onBack }: { name: string; onBack: () => void }) {
  return (
    <HStack spacing="xs" minW={0}>
      <Button variant="subtle" size="sm" onClick={onBack}>
        Apps
      </Button>
      <ChevronRight size={14} aria-hidden />
      <Text as="span" fontSize="14.5px" fontWeight={600} noOfLines={1}>
        {name}
      </Text>
    </HStack>
  )
}
