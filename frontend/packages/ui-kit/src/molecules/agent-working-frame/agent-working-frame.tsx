import { Box, HStack, useDisclosure } from '@chakra-ui/react'
import { Button } from '../../atoms/button'
import { Text } from '../../atoms/text'
import { OrbitLoader } from '../../atoms/orbit-loader'
import { ConfirmModal } from '../confirm-modal/confirm-modal'
import { WorkingAvatar } from '../working-avatar/working-avatar'

/** The colour an agent at work is shown in, the light brand green in both modes, and the dark ink of words on it. */
export const AGENT_ACCENT = 'var(--chakra-colors-mint-400)'
export const ON_AGENT_ACCENT = 'var(--chakra-colors-mint-ink)'

interface Props {
  name: string
  avatar?: string
  /** Taken up but not started yet, no machine free for it: said so, its mark and dots still. */
  isWaiting?: boolean
  onStop: () => void
  /** What it works on, such as "page": Stop asks first whether to stop it working on that. Left out, Stop acts at once. */
  confirmStopOn?: string
}

/** An agent at work on what it covers: an edge round it in the agent's colour, and a pill at its top with the agent's
 *  mark ringed as it works, its dots going, "Following" it or that it waits to start, and a way to stop, asking first
 *  when it should. */
export function AgentWorkingFrame({ name, avatar, isWaiting = false, onStop, confirmStopOn }: Props) {
  const asking = useDisclosure()
  const stop = () => {
    asking.onClose()
    onStop()
  }
  return (
    <>
      <Box
        position="absolute"
        inset={0}
        border="4px solid"
        borderColor={AGENT_ACCENT}
        pointerEvents="none"
        zIndex={2}
      />
      <HStack
        position="absolute"
        top={0}
        left="50%"
        transform="translateX(-50%)"
        zIndex={2}
        bg={AGENT_ACCENT}
        color={ON_AGENT_ACCENT}
        borderBottomRadius="lg"
        pl="sm"
        pr="4px"
        py="4px"
        spacing="sm"
        role="status"
      >
        <WorkingAvatar name={name} src={avatar} size="xs" isWorking={!isWaiting} />
        {!isWaiting && <OrbitLoader size="sm" color={ON_AGENT_ACCENT} />}
        <Text variant="body" fontSize="sm" fontWeight="medium" color={ON_AGENT_ACCENT} whiteSpace="nowrap">
          {isWaiting ? 'Waiting to start' : `Following ${name}`}
        </Text>
        <Button size="sm" variant="subtle" color={ON_AGENT_ACCENT} onClick={confirmStopOn ? asking.onOpen : onStop}>
          Stop
        </Button>
      </HStack>
      {confirmStopOn && (
        <ConfirmModal
          isOpen={asking.isOpen}
          onClose={asking.onClose}
          onConfirm={stop}
          title={`Stop ${name}?`}
          description={`It stops working on this ${confirmStopOn}. What it has made so far stays.`}
          confirmLabel="Stop"
          intent="danger"
        />
      )}
    </>
  )
}
