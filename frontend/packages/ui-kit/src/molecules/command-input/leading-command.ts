import type { ReactNode } from 'react'

/** A command a field's text starts with, such as `/write-artifact`, and what it does, shown on hover. */
export interface LeadingCommand {
  text: string
  title: string
  description: ReactNode
}

/** `command` when `value` starts with it, so a field highlights it; nothing otherwise. */
export function commandIn(value: string, command: LeadingCommand | null | undefined): LeadingCommand | null {
  return command && value.startsWith(command.text) ? command : null
}
