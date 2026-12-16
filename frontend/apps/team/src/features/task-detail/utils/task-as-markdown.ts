import type { Task } from '@blacksmith/api'

/**
 * The whole ticket as one block of markdown, ready to paste somewhere
 * that is not Blacksmith.
 *
 * The description is already markdown — the PM brief is written with
 * headings and bullets, which is what `parseTaskBrief` reads — so it
 * goes through untouched rather than being re-serialised from the
 * parsed shape. Anything the parser does not recognise survives that
 * way too, which matters for the hand-written tickets it treats as
 * unstructured.
 *
 * The code rides in the heading because the copy is meant to leave: a
 * brief pasted into an editor with no ticket number on it cannot be
 * traced back to the work. Someone who wants the code alone already
 * has its own menu item.
 */
export function taskAsMarkdown(task: Task): string {
  const heading = task.code ? `# ${task.code} — ${task.title}` : `# ${task.title}`
  const body = (task.description || '').trim()

  // A ticket the enricher has not written up yet has a title and
  // nothing else. Better a heading on its own than a heading followed
  // by blank lines.
  return body ? `${heading}\n\n${body}\n` : `${heading}\n`
}
