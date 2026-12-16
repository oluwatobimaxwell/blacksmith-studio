/** Colour and cursor codes a terminal would act on, which read as noise in a panel. */
const ANSI = /\u001b\[[0-9;?]*[A-Za-z]/g
/** The same, but for the colour codes (`…m`), which a terminal view draws. */
const ANSI_BUT_COLOR = /\u001b\[[0-9;?]*[A-Za-ln-z]/g

/** The tree's root in a sandbox, then a tree on a shared machine: the prefix every
 *  path in a command's output carries, and the reader has never seen. The same
 *  prefixes `ProgressLine` takes out of a step's own line. */
const SANDBOX_PATH = /\/workspace\/\.worktrees\/job\/tree\//g
const SANDBOX_ROOT = /\/workspace\/\.worktrees\/job\/tree\b/g
const LOCAL_TREE = /\/workspace\/\.worktrees\/[^/\s]+\/[^/\s]+\//g

/** A line a terminal drew over itself, as a progress bar does: `\r` sends it back to
 *  the start, so what came before the last one with anything after it was drawn over. */
const REDRAWN = /[^\n]*\r(?=[^\r\n])/g

/** A command's output as a reader wants it: plain text, each line as it was last drawn,
 *  paths from the repository's root. `keepColor` leaves the colour codes in, for a view
 *  that draws them. */
export function readableOutput(text: string, { keepColor = false } = {}): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(REDRAWN, '')
    .replace(/\r/g, '')
    .replace(keepColor ? ANSI_BUT_COLOR : ANSI, '')
    .replace(SANDBOX_PATH, '')
    .replace(SANDBOX_ROOT, '.')
    .replace(LOCAL_TREE, '')
}
