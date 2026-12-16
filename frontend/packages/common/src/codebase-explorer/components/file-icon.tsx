import { iconForPath } from '../utils'
import { IconBox } from './icon-box'

/**
 * One file's icon.
 *
 * Brand marks carry their own colour, which is the one place in the
 * product that happens. It earns it here: at this size the pictorial
 * logos read on shape alone, but the lettermarks — TS, JS, npm, CSS,
 * YAML — collapse into identical dark squares without it, and those
 * are half the files in a repository. Colour is also what makes this
 * screen legible as the thing it is; every editor an apprentice will
 * open does the same, and the marks stay inside a 300px rail rather
 * than spreading into the product.
 *
 * The generic shapes stay in the row's ink, which sorts the tree by
 * itself: what a technology owns is coloured, what is just data is
 * grey.
 *
 * `title=""` because the marks ship an accessible title by default —
 * "React", "Python" — and the row already says the file's name. Left
 * in, it reads out twice and puts a tooltip over a filename.
 *
 * `inInk` drops the brand colour and takes the surrounding text colour
 * instead. For anywhere the icon does not sit on the page's own
 * ground: on a selected row the background is the accent, which is
 * near-black in light mode, and a dark lettermark disappears into it
 * entirely.
 */
export function FileIcon({ name, inInk = false }: { name: string; inInk?: boolean }) {
  const glyph = iconForPath(name)

  if (glyph.kind === 'shape') {
    return (
      <IconBox>
        <glyph.Icon size={15} aria-hidden />
      </IconBox>
    )
  }

  return (
    <IconBox>
      <glyph.Icon size={14} color={glyph.inInk || inInk ? undefined : 'default'} title="" aria-hidden />
    </IconBox>
  )
}
