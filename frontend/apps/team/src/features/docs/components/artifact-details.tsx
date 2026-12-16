import { VStack } from '@chakra-ui/react'
import { Info } from 'lucide-react'
import {
  IconButton,
  Popover,
  PopoverContent,
  PopoverTrigger,
  TextareaField,
  TextField,
  Tooltip,
} from '@blacksmith/ui-kit'

interface Props {
  draft: { title: string; summary: string }
  change: (part: { title?: string; summary?: string }) => void
  /** Where it opens: above a floating bar, below the title bar. */
  placement?: 'top' | 'bottom-end'
}

/** An artifact's title and the line its card shows, opened from its floating bar or its title bar. */
export function ArtifactDetails({ draft, change, placement = 'top' }: Props) {
  return (
    <Popover placement={placement} isLazy>
      <Tooltip label="Details" openDelay={200}>
        <span>
          <PopoverTrigger>
            <IconButton
              aria-label="Details"
              icon={<Info size={14} aria-hidden />}
              size="sm"
              variant="ghost"
              borderRadius="full"
            />
          </PopoverTrigger>
        </span>
      </Tooltip>
      <PopoverContent w="320px" p="md" borderRadius="xl" boxShadow="lg">
        <VStack align="stretch" spacing="md">
          <TextField
            label="Title"
            size="sm"
            value={draft.title}
            onChange={(event) => change({ title: event.target.value })}
            placeholder="What is it called?"
          />
          <TextareaField
            label="Summary"
            size="sm"
            value={draft.summary}
            onChange={(event) => change({ summary: event.target.value })}
            placeholder="What it is for, in a line."
            rows={2}
          />
        </VStack>
      </PopoverContent>
    </Popover>
  )
}
