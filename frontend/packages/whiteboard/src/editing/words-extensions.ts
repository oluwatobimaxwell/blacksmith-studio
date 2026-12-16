import StarterKit from '@tiptap/starter-kit'
import { WordColourMark } from './word-colour-mark'

/** What typing on the board can make: lines of words, bulleted or numbered, with bold, italic, underline,
 *  strikethrough, code, links and colours, undone in place. */
export const WORDS_EXTENSIONS = [
  StarterKit.configure({
    heading: false,
    blockquote: false,
    codeBlock: false,
    horizontalRule: false,
    dropcursor: false,
    gapcursor: false,
    trailingNode: false,
    link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
  }),
  WordColourMark,
]
