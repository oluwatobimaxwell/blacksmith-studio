import type { ProjectDocument } from '@blacksmith/api'
import { stripRepeatedTitle } from './strip-repeated-title'

const LENGTH = 420

/** The start of what is written in an artifact, as plain lines with the markdown's marks taken out; its summary when
 *  nothing is written in it. */
export function docExcerpt(doc: ProjectDocument): string {
  const text = stripRepeatedTitle(doc.body ?? '', doc.title)
    .slice(0, LENGTH * 2)
    .replace(/^\s*```.*$/gm, '')
    .replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(#{1,6}|>|[-*+])\s+/gm, '')
    .replace(/\*\*|__|`/g, '')
    .replace(/^[ \t]*\|[ \t]*|[ \t]*\|[ \t]*$/gm, '')
    .replace(/[ \t]*\|[ \t]*/g, '  ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
  return (text || doc.summary || '').slice(0, LENGTH)
}
