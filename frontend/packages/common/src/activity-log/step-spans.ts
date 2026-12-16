/**
 * One progress line, split into prose and the thing it names.
 *
 * The backend writes steps as "reading `api/views.py`" — one sentence
 * with the path, pattern or command in backticks, the same convention
 * the thread messages use. Rendered as written, the reader gets the
 * backticks; rendered as code throughout, a sentence turns into a
 * terminal. Splitting is what lets the path be set in mono and the
 * sentence stay prose.
 */

export interface StepSpan {
  text: string
  /** True for what sat between backticks. */
  code: boolean
}

export function stepSpans(line: string): StepSpan[] {
  // An odd number of backticks means an unclosed span. Splitting on
  // them alternates regardless, which renders the tail as prose —
  // the right way to be wrong about a line we only ever display.
  return line
    .split('`')
    .map((text, index) => ({ text, code: index % 2 === 1 }))
    .filter((span) => span.text.length > 0)
}
