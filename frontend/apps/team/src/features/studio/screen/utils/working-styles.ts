import { GraduationCap, Hammer, Lightbulb, type LucideIcon } from 'lucide-react'
import type { WorkingStyleEnum } from '@blacksmith/api'

export interface WorkingStyleOption {
  value: WorkingStyleEnum
  /** In the composer's style menu. */
  label: string
  icon: LucideIcon
  description: string
}

/** How the teammate can work with a developer, in the order the menu lists them. */
const BUILD: WorkingStyleOption = {
  value: 'build',
  label: 'Build it for me',
  icon: Hammer,
  description: 'The agent does the work and keeps you posted.',
}

export const WORKING_STYLES: WorkingStyleOption[] = [
  BUILD,
  {
    value: 'explain',
    label: 'Explain as you go',
    icon: Lightbulb,
    description: 'The agent does the work and says why it chose what it did.',
  },
  {
    value: 'teach',
    label: 'Teach me',
    icon: GraduationCap,
    description: 'The agent stops at the parts worth learning and has you decide or write them.',
  },
]

export function workingStyleOption(value: WorkingStyleEnum | undefined): WorkingStyleOption {
  return WORKING_STYLES.find((option) => option.value === value) ?? BUILD
}

/** The style everyone starts in, which the composer's tray leaves unsaid. */
export function isDefaultWorkingStyle(option: WorkingStyleOption): boolean {
  return option.value === BUILD.value
}
