import { CornerDownLeft } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Button, Composer } from '@blacksmith/ui-kit'
import { LogPickHeader } from './log-pick-header'
import { useLogPickComposer } from './use-log-pick-composer'
import type { LogSelection } from './use-log-selection'

/** A box opened under picked log lines, as a comment opens under picked code: ask about them and send them to the
 *  chat now, Enter doing the same, or add them to its next message. Esc lets them go. */
export function LogPickComposer({ selection }: { selection: LogSelection }) {
  const composer = useLogPickComposer(selection)
  return (
    <Box
      mx="sm"
      my="sm"
      maxW="720px"
      fontFamily="body"
      onKeyDown={composer.onKeyDown}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <Composer
        autoFocus
        value={composer.note}
        onChange={composer.setNote}
        onSend={({ text }) => composer.send(text)}
        hasContext
        placeholder="Ask about these lines, or send them as they are"
        sendLabel={`Send to ${selection.to}`}
        header={<LogPickHeader selection={selection} />}
        leftTray={
          <Button
            size="sm"
            variant="subtle"
            leftIcon={<CornerDownLeft size={14} aria-hidden />}
            onClick={composer.attach}
          >
            Add to chat
          </Button>
        }
        minRows={2}
        maxRows={10}
      />
    </Box>
  )
}
