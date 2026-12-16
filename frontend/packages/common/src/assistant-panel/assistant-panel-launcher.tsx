import { Avatar, DragHandle, Flex, Text } from '@blacksmith/ui-kit'
import { askAssistant } from './utils/ask-assistant'

interface Props {
  /** Who answers; absent while they load. */
  name?: string
  avatarUrl?: string | null
  onOpen: () => void
}

/** In a side panel's place while it is closed, floating over the page: a pill with the teammate's face and a way to
 *  ask them, that opens the panel, and a grip at its start to move it by, in a `FloatingDraggable`. */
export function AssistantPanelLauncher({ name, avatarUrl, onOpen }: Props) {
  const label = askAssistant(name)
  return (
    <Flex
      align="center"
      h="44px"
      pl="xs"
      bg="surface.raised"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="full"
      boxShadow="lg"
      overflow="hidden"
    >
      <DragHandle label={`Move ${label}`} />
      <Flex
        as="button"
        type="button"
        aria-label={label}
        onClick={onOpen}
        align="center"
        gap="sm"
        h="full"
        pl="xs"
        pr="lg"
        color="ink"
        transition="background 0.15s"
        _hover={{ bg: 'surface.paper' }}
      >
        <Avatar size="sm" name={name} src={avatarUrl ?? undefined} />
        <Text as="span" fontSize="13px" fontWeight={500}>
          {label}
        </Text>
      </Flex>
    </Flex>
  )
}
