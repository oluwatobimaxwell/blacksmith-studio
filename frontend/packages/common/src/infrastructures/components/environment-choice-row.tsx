import { createElement } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Check } from 'lucide-react'
import { Center } from '@chakra-ui/react'
import { RecordRow } from '@blacksmith/ui-kit'

interface Props {
  icon: LucideIcon
  title: string
  description: string
  isPicked: boolean
  onPick: () => void
}

/** One choice in a list of environments or their types: its icon on a tile, what it is, and a check on the one picked. */
export function EnvironmentChoiceRow({ icon, title, description, isPicked, onPick }: Props) {
  return (
    <RecordRow
      start={
        <Center
          w="32px"
          h="32px"
          borderRadius="md"
          bg={isPicked ? 'brand.soft' : 'surface.subtle'}
          color={isPicked ? 'brand.text' : 'ink.muted'}
        >
          {createElement(icon, { size: 16, 'aria-hidden': true })}
        </Center>
      }
      title={title}
      subtitle={description}
      end={isPicked && <Check size={16} aria-hidden />}
      hideChevron
      onClick={onPick}
    />
  )
}
