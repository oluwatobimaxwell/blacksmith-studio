import type { MouseEvent } from 'react'
import { Box } from '@chakra-ui/react'
import { Avatar, Tooltip } from '@blacksmith/ui-kit'
import type { StudioPerson } from '../../../run/utils/run-clock/studio-cast'

interface Props {
  teammate: StudioPerson
  onClick: () => void
}

/** Passing a note to the teammate's chat, as the teammate's face, named on hover. */
export function AddToChatButton({ teammate, onClick }: Props) {
  return (
    <Tooltip label={`Add to chat with ${teammate.name}`} openDelay={200}>
      <Box
        as="button"
        type="button"
        aria-label={`Add to chat with ${teammate.name}`}
        display="inline-flex"
        borderRadius="full"
        transition="transform 120ms ease, box-shadow 120ms ease"
        _hover={{ transform: 'scale(1.08)', boxShadow: '0 0 0 2px var(--chakra-colors-accent)' }}
        _focusVisible={{ boxShadow: 'outline', outline: 'none' }}
        onClick={(event: MouseEvent) => {
          event.stopPropagation()
          onClick()
        }}
      >
        <Avatar size="xs" boxSize="22px" name={teammate.name} src={teammate.avatarUrl ?? undefined} />
      </Box>
    </Tooltip>
  )
}
