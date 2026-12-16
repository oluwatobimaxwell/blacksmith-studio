import { ArrowRight } from 'lucide-react'
import { Button, Flex } from '@blacksmith/ui-kit'

interface Props {
  label: string
  /** Opens where all of them are; the picker closes first. */
  onOpen: () => void
  onClose: () => void
}

/** A tray picker's foot: going to where all of what it lists are. */
export function PickerFoot({ label, onOpen, onClose }: Props) {
  return (
    <Flex justify="flex-end" px="sm" py="xs" borderTop="1px solid" borderColor="border.subtle">
      <Button
        size="xs"
        variant="ghost"
        color="ink.muted"
        rightIcon={<ArrowRight size={12} aria-hidden />}
        onClick={() => {
          onClose()
          onOpen()
        }}
      >
        {label}
      </Button>
    </Flex>
  )
}
