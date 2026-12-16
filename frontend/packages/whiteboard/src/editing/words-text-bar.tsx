import type { Editor } from '@tiptap/react'
import { ActionDock, ActionDockToggle, dockIcon } from '@blacksmith/ui-kit'
import { AlignControl } from '../chrome/controls/align-control'
import { ChoiceControl } from '../chrome/controls/choice-control'
import { ColourPicker } from '../chrome/controls/colour-picker'
import { TextSizeControl } from '../chrome/controls/text-size-control'
import { wordInk } from '../elements/shared/board-colours'
import { useTextBar } from '../hooks/use-text-bar'
import type { useWordsEditor } from '../hooks/use-words-editor'
import { LinkControl } from './link-control'
import { TextColourIcon } from './text-colour-icon'
import { WORD_LIST_CHOICES } from './word-list-choices'
import { WORD_MARK_BUTTONS } from './word-mark-buttons'

interface Props {
  editor: Editor
  words: ReturnType<typeof useWordsEditor>
}

/** The bar over words being typed, in place of the element's: its size, marks, colour, lists, alignment and links,
 *  for the selected words or where the caret is. Pressing it keeps the typing going. */
export function WordsTextBar({ editor, words }: Props) {
  const bar = useTextBar(editor, words)
  if (!bar.at) return null
  const list = WORD_LIST_CHOICES.find((choice) => choice.list === bar.list) ?? WORD_LIST_CHOICES[0]!
  return (
    <ActionDock
      data-words-ui
      top={`${bar.at.y}px`}
      left={`${bar.at.x}px`}
      bottom="auto"
      onMouseDown={(event) => {
        if (!(event.target instanceof HTMLInputElement)) event.preventDefault()
      }}
    >
      {bar.hasSize && bar.elementProps && <TextSizeControl {...bar.elementProps} />}
      {WORD_MARK_BUTTONS.map(({ mark, icon, label }) => (
        <ActionDockToggle
          key={mark}
          icon={icon}
          label={label}
          tooltip={label}
          isPressed={bar.marks[mark]}
          onClick={() => bar.toggle(mark)}
        />
      ))}
      <ColourPicker
        label="Text colour"
        value={bar.colour}
        shownAs={wordInk}
        none={{ label: 'Default', shownAs: bar.ink }}
        choose={bar.setColour}
        onClose={bar.refocus}
        icon={<TextColourIcon colour={bar.colour ? wordInk(bar.colour) : bar.ink} />}
      />
      <ChoiceControl
        label="List"
        icon={dockIcon(list.icon)}
        choices={WORD_LIST_CHOICES.map((choice) => ({
          label: choice.label,
          icon: dockIcon(choice.icon),
          isChosen: choice.list === bar.list,
          choose: () => bar.setList(choice.list),
        }))}
      />
      {bar.hasAlign && bar.elementProps && <AlignControl {...bar.elementProps} />}
      <LinkControl current={bar.link} setLink={bar.setLink} />
    </ActionDock>
  )
}
