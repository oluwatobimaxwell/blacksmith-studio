import { Box } from '@chakra-ui/react'
import { Button, RecordRow, Text, Tooltip } from '@blacksmith/ui-kit'
import type { SandboxEntry } from '../hooks/use-sandboxes-drawer'
import { HOLDER_ICON } from '../utils'

interface Props {
  entry: SandboxEntry
  isFreeing: boolean
  onFree: (entry: SandboxEntry) => void
}

/** One sandbox: what it runs for, whose it is and what is happening in it; freeing it for whoever may, and why not
 *  for anyone else, said in its place. */
export function SandboxRow({ entry, isFreeing, onFree }: Props) {
  const { sandbox } = entry
  const Icon = HOLDER_ICON[sandbox.holder_kind]
  const label = sandbox.is_busy ? 'Stop and free' : 'Free up'
  return (
    <RecordRow
      isOnPage
      hasNestedControls
      start={
        <Box color={sandbox.is_busy ? 'success' : 'ink.faint'} display="inline-flex">
          <Icon size={14} aria-hidden />
        </Box>
      }
      title={entry.title}
      subtitle={entry.line}
      end={
        sandbox.can_free ? (
          <Button
            size="xs"
            variant={sandbox.is_busy ? 'secondary' : 'soft'}
            isLoading={isFreeing}
            onClick={() => onFree(entry)}
          >
            {label}
          </Button>
        ) : (
          <Tooltip label={sandbox.free_refusal}>
            <Text as="span" tabIndex={0} fontSize="12px" color="ink.faint" whiteSpace="nowrap">
              {entry.locked}
            </Text>
          </Tooltip>
        )
      }
    />
  )
}
