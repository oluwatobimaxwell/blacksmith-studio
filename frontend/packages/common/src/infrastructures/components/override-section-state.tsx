import { HStack } from '@chakra-ui/react'
import { Badge, Button } from '@blacksmith/ui-kit'

interface Props {
  isSet: boolean
  onReset: () => void
}

/** Whether a part of its configuration follows the project's or is its own, and the way back to the project's. */
export function OverrideSectionState({ isSet, onReset }: Props) {
  if (!isSet) return <Badge intent="neutral">The project's</Badge>
  return (
    <HStack spacing="xs">
      <Badge intent="primary">Its own</Badge>
      <Button size="xs" variant="subtle" onClick={onReset}>
        Use the project's
      </Button>
    </HStack>
  )
}
