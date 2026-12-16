import { Box } from '@chakra-ui/react'
import { EditorContent } from '@tiptap/react'
import { LINE_HEIGHT } from '../elements/shared/text-sizes'
import { BOLD_WEIGHT, CODE_STYLE, LINK_INK, LIST_INDENT } from '../elements/shared/word-styles'
import { useRichWords } from '../hooks/use-rich-words'
import { WordsTextBar } from './words-text-bar'

/** Typing an element's words in place, looking as they do on the board, marks and lists and all, with the text bar
 *  above them. Escape, or pressing anywhere else, keeps them. */
export function WordsEditor() {
  const words = useRichWords()
  if (!words.element || !words.screenBox || !words.editor) return null
  const { screenBox: box } = words
  return (
    <>
      <Box
        data-words-ui
        position="absolute"
        left={`${box.x}px`}
        top={`${box.y}px`}
        w={`${Math.max(box.w, 120)}px`}
        minH={`${box.h}px`}
        p={`${words.inset}px`}
        display="flex"
        flexDirection="column"
        justifyContent={words.isTop ? 'flex-start' : 'center'}
        textAlign={words.align}
        color={words.look.ink}
        fontFamily="body"
        fontSize={`${words.fontSize}px`}
        fontWeight={words.look.bold ? BOLD_WEIGHT : undefined}
        lineHeight={LINE_HEIGHT}
        overflowWrap="anywhere"
        sx={{
          '.ProseMirror': { outline: 'none', caretColor: 'currentColor' },
          '.ProseMirror p': { margin: 0, minHeight: '1lh' },
          '.ProseMirror ul, .ProseMirror ol': { margin: 0, paddingLeft: LIST_INDENT, textAlign: 'left' },
          '.ProseMirror ul': { listStyleType: 'disc' },
          '.ProseMirror ol': { listStyleType: 'decimal' },
          '.ProseMirror strong': { fontWeight: BOLD_WEIGHT },
          '.ProseMirror a': { color: LINK_INK, textDecoration: 'underline' },
          '.ProseMirror code': CODE_STYLE,
          '.ProseMirror ::selection': { bg: 'blue.200', _dark: { bg: 'blue.700' } },
        }}
      >
        <EditorContent editor={words.editor} />
      </Box>
      <WordsTextBar editor={words.editor} words={words} />
    </>
  )
}
