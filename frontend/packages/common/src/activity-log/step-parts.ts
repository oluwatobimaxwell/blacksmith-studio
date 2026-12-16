import { sentenceCase } from './sentence-case'
import { stepSpans } from './step-spans'

export interface StepTarget {
  /** What is scanned for: a file's name, or the whole command or pattern. */
  name: string
  /** Where a file lives, shown under its name. Empty for anything that is not a path. */
  context: string
  /** Everything, for the hover. */
  full: string
}

export interface StepParts {
  /** What the step did: "Reading", "Searching for", "Starting the sandbox". */
  action: string
  target: StepTarget | null
}

/** A step split into what it did and what it did it to, with a path split into its name and folder. */
export function stepParts(line: string): StepParts {
  const spans = stepSpans(line)
  const action = sentenceCase(
    spans
      .filter((span) => !span.code)
      .map((span) => span.text)
      .join('')
      .trim(),
  )
  const code = spans.find((span) => span.code)?.text.trim()
  if (!code) return { action, target: null }

  const slash = code.lastIndexOf('/')
  const isPath = !/[\s*]/.test(code) && slash > 0 && slash < code.length - 1
  return {
    action,
    target: isPath
      ? { name: code.slice(slash + 1), context: code.slice(0, slash), full: code }
      : { name: code, context: '', full: code },
  }
}
