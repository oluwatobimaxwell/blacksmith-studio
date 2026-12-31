import { Button, Text, Tooltip } from '@blacksmith/ui-kit'
import type { SandboxEntry } from '../utils'

interface Props {
  entry: SandboxEntry
  isFreeing: boolean
  onFree: (entry: SandboxEntry) => void
}

/** Freeing a sandbox for whoever may, stopping its turn first when it is busy; for anyone else, why not. */
export function SandboxFreeAction({ entry, isFreeing, onFree }: Props) {
  const { sandbox } = entry
  if (!sandbox.can_free) {
    return (
      <Tooltip label={sandbox.free_refusal}>
        <Text as="span" tabIndex={0} fontSize="12px" color="ink.faint" whiteSpace="nowrap">
          {entry.locked}
        </Text>
      </Tooltip>
    )
  }
  return (
    <Button
      size="xs"
      variant={sandbox.is_busy ? 'secondary' : 'soft'}
      isLoading={isFreeing}
      onClick={() => onFree(entry)}
    >
      {sandbox.is_busy ? 'Stop and free' : 'Free up'}
    </Button>
  )
}
