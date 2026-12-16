import type { LucideIcon } from 'lucide-react'
import { ActionDockToggle } from '@blacksmith/ui-kit'
import { definitionOf } from '../../registry/element-registry'
import type { ControlProps } from '../../registry/element-definition'
import { isAllMarked, toggledMark, type WordMark } from '../../elements/shared/inline-marks'

interface Props extends ControlProps {
  mark: WordMark
  icon: LucideIcon
  label: string
}

/** A mark put on or taken off all the words of what is selected, pressed while they all carry it. */
export function MarkControl({ elements, actions, mark, icon, label }: Props) {
  const wordsOf = (type: string) => definitionOf(type)?.words
  const isPressed = elements.every((element) => {
    const words = wordsOf(element.type)
    return !!words && isAllMarked(words.get(element), mark)
  })
  return (
    <ActionDockToggle
      icon={icon}
      label={label}
      tooltip={label}
      isPressed={isPressed}
      onClick={() =>
        actions.update((element) => {
          const words = wordsOf(element.type)
          return words ? words.set(element, toggledMark(words.get(element), mark)) : element
        })
      }
    />
  )
}
