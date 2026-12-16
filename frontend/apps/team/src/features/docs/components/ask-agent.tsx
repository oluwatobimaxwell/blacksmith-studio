import { Box } from '@chakra-ui/react'
import { Button } from '@blacksmith/ui-kit'
import { AgentAvatar } from '@/shared/components/agent-avatar'
import type { AskAgentBoxState } from '../hooks/use-ask-agent-box'
import { AskAgentBox } from './ask-agent-box'

/** Asking the agent for a change, from an artifact's floating bar: the box to describe it opens over the bar. Shown only where
 *  somebody can be asked. */
export function AskAgent({ box }: { box: AskAgentBoxState }) {
  if (!box.isAvailable) return null
  return (
    <>
      <Button
        variant="soft"
        size="sm"
        borderRadius="md"
        leftIcon={
          <Box as="span" display="flex" aria-hidden>
            <AgentAvatar size="2xs" />
          </Box>
        }
        onClick={box.toggle}
        aria-expanded={box.isOpen}
      >
        Ask agent
      </Button>
      {box.isOpen && <AskAgentBox box={box} />}
    </>
  )
}
