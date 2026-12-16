import type { Rect } from '../../model/geometry'
import { pixelsOf } from '../shared/text-sizes'
import { wordsGuess } from '../shared/words-guess'
import type { TextElement } from './text-element'

/** The box words take: as wide as they wrap at, or as their longest line, and as tall as their lines. */
export function textBox(element: TextElement): Rect {
  const size = wordsGuess(element.text || ' ', pixelsOf(element.size), element.wrap)
  return { x: element.x, y: element.y, w: element.wrap ?? size.w, h: size.h }
}
