import { Box, HStack, VStack } from '@chakra-ui/react'
import { CommandInput } from '@blacksmith/ui-kit'
import { SendToAgentButton } from './send-to-agent-button'
import type { AskAgentBoxState } from '../hooks/use-ask-agent-box'
import { AskedElementChip } from './asked-element-chip'

/** Where a change is asked of the agent, rising over the floating bar it opened from, with the element picked for it
 *  if any: Enter sends it, Escape puts it away. */
export function AskAgentBox({ box }: { box: AskAgentBoxState }) {
  return (
    <Box
      position="absolute"
      bottom="calc(100% + 10px)"
      left="50%"
      transform="translateX(-50%)"
      w="min(560px, 90vw)"
      bg="surface.paper"
      border="1px solid"
      borderColor="border"
      borderRadius="xl"
      boxShadow="lg"
      px="md"
      py="xs"
    >
      <VStack align="stretch" spacing="xs">
        {box.asked && <AskedElementChip asked={box.asked} onRemove={box.forgetElement} />}
        <HStack spacing="sm">
          <CommandInput
            aria-label="Describe a change"
            placeholder={box.asked ? 'Describe the change to this element' : 'Describe a change'}
            value={box.request}
            command={box.command}
            onChange={(event) => box.setRequest(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') box.send()
              if (event.key === 'Escape') box.close()
            }}
            variant="unstyled"
            autoFocus
          />
          <SendToAgentButton isDisabled={!box.canSend} onClick={box.send} />
        </HStack>
      </VStack>
    </Box>
  )
}
