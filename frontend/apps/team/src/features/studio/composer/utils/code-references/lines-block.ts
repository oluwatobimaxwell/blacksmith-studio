import { languageForPath } from '@blacksmith/common/codebase-explorer'
import { quoteLines } from '../quote-lines'
import { codeFence } from './code-fence'
import type { LinesReference } from './code-reference'

/** Lines of code as a message quotes them: the file and lines, the code fenced in its language, then what was said. */
export function linesBlock(reference: LinesReference): string {
  const span =
    reference.start === reference.end ? `line ${reference.start}` : `lines ${reference.start}-${reference.end}`
  const before = reference.side === 'old' ? ', before the change' : ''
  const fence = codeFence(reference.code)
  const language = languageForPath(reference.path)
  return [
    `On \`${reference.path}\` ${span}${before}:`,
    `${fence}${language === 'plain' ? '' : language}`,
    reference.code,
    fence,
    ...quoteLines(reference.note),
  ].join('\n')
}
