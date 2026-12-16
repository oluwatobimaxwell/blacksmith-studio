import { HStack } from '@chakra-ui/react'
import {
  ActionDockTrigger,
  Button,
  dockIcon,
  Input,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
} from '@blacksmith/ui-kit'
import { Link2 } from 'lucide-react'
import { useLinkDraft } from '../hooks/use-link-draft'

interface Props {
  current: string | undefined
  setLink: (href: string | undefined) => void
}

/** The text bar's link button: the selected words' address, typed in and kept with Enter, or taken off. */
export function LinkControl({ current, setLink }: Props) {
  const draft = useLinkDraft(current, setLink)
  return (
    <Popover placement="bottom" isLazy returnFocusOnClose={false} {...draft.popover}>
      <PopoverTrigger>
        <ActionDockTrigger icon={dockIcon(Link2)} aria-label="Link" title="Link (⌘K)" />
      </PopoverTrigger>
      <PopoverContent w="auto" data-words-ui>
        <PopoverBody>
          <HStack spacing="xs">
            <Input
              size="sm"
              w="240px"
              autoFocus
              placeholder="https://"
              aria-label="Link address"
              value={draft.typed}
              onChange={(event) => draft.type(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && draft.keep()}
            />
            <Button size="sm" variant="primary" onClick={draft.keep}>
              Apply
            </Button>
            {current && (
              <Button size="sm" variant="subtle" onClick={draft.remove}>
                Remove
              </Button>
            )}
          </HStack>
        </PopoverBody>
      </PopoverContent>
    </Popover>
  )
}
