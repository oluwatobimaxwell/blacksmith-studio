import { useRef, useState } from 'react'
import { Box, useMultiStyleConfig } from '@chakra-ui/react'
import { Input, type InputProps } from '../../atoms/input'
import { CommandHighlight } from './command-highlight'
import { commandIn, type LeadingCommand } from './leading-command'

export interface CommandInputProps extends Omit<InputProps, 'value'> {
  value: string
  /** The command `value` may start with: highlighted when it does, as in a chat's composer. */
  command?: LeadingCommand | null
}

/** A one-line input that highlights the command its text starts with, telling what it does on hover. */
export function CommandInput({ command, value, size, variant, onScroll, ...input }: CommandInputProps) {
  const [left, setLeft] = useState(0)
  const ref = useRef<HTMLInputElement>(null)
  const field = useMultiStyleConfig('Input', { size, variant }).field as Record<string, string>
  const shown = commandIn(value, command)
  return (
    <Box position="relative" flex={1} minW={0}>
      <Input
        {...input}
        ref={ref}
        size={size}
        variant={variant}
        value={value}
        color={shown ? 'transparent' : undefined}
        caretColor="ink"
        onScroll={(event) => {
          setLeft(event.currentTarget.scrollLeft)
          onScroll?.(event)
        }}
      />
      {shown && (
        <CommandHighlight
          value={value}
          command={shown}
          scroll={{ top: 0, left }}
          onPress={() => ref.current?.focus()}
          display="flex"
          alignItems="center"
          whiteSpace="pre"
          fontFamily={field.fontFamily}
          fontSize={field.fontSize}
          px={field.px}
        />
      )}
    </Box>
  )
}
