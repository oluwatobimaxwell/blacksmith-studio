import { dockIcon } from '@blacksmith/ui-kit'
import { Type } from 'lucide-react'
import { TEXT_SIZES, type TextSize } from '../../elements/shared/text-sizes'
import type { ControlProps } from '../../registry/element-definition'
import { ChoiceControl } from './choice-control'

const NAMES: Record<TextSize, string> = {
  small: 'Small',
  body: 'Body',
  large: 'Large',
  title: 'Extra large',
  huge: 'Huge',
}

/** The size of the words of what is selected. */
export function TextSizeControl({ elements, actions }: ControlProps) {
  const sizeOf = (size: unknown) => size ?? 'body'
  return (
    <ChoiceControl
      label="Text size"
      icon={dockIcon(Type)}
      choices={(Object.keys(TEXT_SIZES) as TextSize[]).map((size) => ({
        label: `${NAMES[size]} ${TEXT_SIZES[size]}`,
        isChosen: elements.every((element) => sizeOf(element.size) === size),
        choose: () => actions.update((element) => ({ ...element, size })),
      }))}
    />
  )
}
