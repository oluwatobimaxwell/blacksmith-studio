import { type HostingChoice } from '@/data/dedicated/hosting-choice'
import { HOSTING_CHOICES } from '@/data/dedicated/hosting-choices'

export interface DedicatedSetupForm {
  name: string
  email: string
  company: string
  hosting: HostingChoice
  notes: string
  /** The bot trap: hidden from people. */
  website: string
}

/** The form's answers as the email the team reads: the company and where to host first, then whatever was added. */
export function dedicatedMessageText(form: DedicatedSetupForm): string {
  const hosting = HOSTING_CHOICES.find((choice) => choice.value === form.hosting)?.label ?? form.hosting
  const lines = [`Company: ${form.company.trim()}`, `Where to host it: ${hosting}`]
  const notes = form.notes.trim()
  return notes ? `${lines.join('\n')}\n\n${notes}` : lines.join('\n')
}
