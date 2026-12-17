import { parseStepRecord, stepText } from './step-record'

export interface AskedOption {
  /** Ends in "(Recommended)" on the one the teammate would take. */
  label: string
  description: string
  /** What it looks like, as code or a mockup, shown in a monospace box. Empty when it has none. */
  preview: string
}

/** One of the questions in a call. */
export interface AskedItem {
  question: string
  /** A short tag for it, a word or two. */
  header: string
  /** Any number of the options may be chosen, not just one. */
  isMulti: boolean
  options: AskedOption[]
}

/** The questions the teammate put to the developer in one `AskUserQuestion` call. */
export interface AskedQuestion {
  questions: AskedItem[]
}

const raw = (value: unknown): string => (typeof value === 'string' ? value.replace(/^\n+/, '').trimEnd() : '')
const records = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    : []

function nativeItem(item: Record<string, unknown>): AskedItem {
  return {
    question: stepText(item.question),
    header: stepText(item.header),
    isMulti: item.multiSelect === true,
    options: records(item.options)
      .map((option) => ({
        label: stepText(option.label),
        description: stepText(option.description),
        preview: raw(option.preview),
      }))
      .filter((option) => option.label),
  }
}

/** A question from the retired `ask_developer` tool, in the native shape. */
function legacyItem(asked: Record<string, unknown>): AskedItem {
  const recommended = stepText(asked.recommended)
  return {
    question: stepText(asked.question),
    header: '',
    isMulti: false,
    options: records(asked.options)
      .map((option) => {
        const label = stepText(option.label)
        return {
          label: label && label === recommended ? `${label} (Recommended)` : label,
          description: stepText(option.detail),
          preview: raw(option.example),
        }
      })
      .filter((option) => option.label),
  }
}

/** The questions kept on an `ask` step, or null when the line is not one. */
export function parseAskedQuestion(line: string): AskedQuestion | null {
  const asked = parseStepRecord(line)
  if (!asked) return null
  const items = Array.isArray(asked.questions) ? records(asked.questions).map(nativeItem) : [legacyItem(asked)]
  const questions = items.filter((item) => item.question)
  return questions.length > 0 ? { questions } : null
}

/** The questions in words, for a line on the activity log. */
export function askedQuestionText(asked: AskedQuestion): string {
  return asked.questions.map((item) => item.question).join(' ')
}
