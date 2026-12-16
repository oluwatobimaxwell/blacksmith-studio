import type { ReactNode } from 'react'
import { Box, Portal, VStack } from '@chakra-ui/react'
import { Button } from '../../atoms/button'
import { PasswordField } from '../../atoms/password-field'
import { Popover, PopoverAnchor } from '../../atoms/popover'
import { TextField, type TextFieldProps } from '../../atoms/text-field'
import { TextareaField, type TextareaFieldProps } from '../../atoms/textarea-field'
import { MentionPopup } from './mention-popup'
import type { MentionItem, MentionTrigger } from './mention-types'
import { useMentionField } from './use-mention-field'

type SharedProps = Omit<TextFieldProps & TextareaFieldProps, 'value' | 'onChange' | 'as' | 'type'>

export interface MentionFieldProps extends SharedProps {
  /** The control: one line, several lines, or a password. */
  as?: 'input' | 'textarea' | 'password'
  value: string
  onChange: (next: string) => void
  /** What can be inserted. */
  items: readonly MentionItem[]
  /** What, typed, opens the list: `@`, or a prefix. */
  triggers: readonly MentionTrigger[]
  /** The text an item picked writes in; its label by default. */
  onInsert?: (item: MentionItem) => string
  /** A button under the field that opens the list without typing, with this text; none without it. */
  insertLabel?: ReactNode
  searchPlaceholder?: string
  emptyText?: (search: string) => string
}

const CONTROLS = { input: TextField, textarea: TextareaField, password: PasswordField } as const

/** A field that inserts things into its text: typing a trigger opens a list over it, in a portal above everything,
 *  with a search holding what followed the trigger; the one picked is written in where the trigger began. */
export function MentionField({
  as = 'input',
  value,
  onChange,
  items,
  triggers,
  onInsert = (item) => item.label,
  insertLabel,
  searchPlaceholder = 'Search',
  emptyText = (search) => `Nothing matches “${search}”.`,
  ...fieldProps
}: MentionFieldProps) {
  const mention = useMentionField({ value, onChange, items, triggers, onInsert })
  const Control = CONTROLS[as] as typeof TextField
  return (
    <VStack align="stretch" spacing="xs">
      <Popover
        isOpen={mention.isOpen}
        onClose={mention.close}
        placement="bottom-start"
        isLazy
        returnFocusOnClose={false}
      >
        <PopoverAnchor>
          <Box>
            <Control {...(fieldProps as TextFieldProps)} {...mention.controlProps} />
          </Box>
        </PopoverAnchor>
        <Portal>
          <MentionPopup mention={mention} searchPlaceholder={searchPlaceholder} emptyText={emptyText} />
        </Portal>
      </Popover>
      {insertLabel && (
        <Box>
          <Button variant="link" size="xs" onClick={mention.ask}>
            {insertLabel}
          </Button>
        </Box>
      )}
    </VStack>
  )
}
