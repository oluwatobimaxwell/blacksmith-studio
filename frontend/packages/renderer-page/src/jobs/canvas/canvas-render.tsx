import '@blacksmith/ui-kit/fonts.css'
import { ChakraProvider } from '@chakra-ui/react'
import { theme } from '@blacksmith/ui-kit/theme'
import { BoardPicture, PICTURE_ID, type BoardDocument } from '@blacksmith/whiteboard'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { pictureDrawn } from '../../utils/picture-drawn'
import { picturesLoaded } from '../../utils/pictures-loaded'

/** The longest side of a picture of a board, so a big board stays a picture the agent can read. */
const MAX_SIDE = 2400
/** The faces the board's words are drawn in: the kit's body font, plain and bold. */
const FACES = ['400 16px Inter', '600 16px Inter', '700 16px Inter']

/** A board in our own format drawn on the page in light mode, its pictures from their links; the renderer takes its
 *  screenshot. */
export async function canvasRender(input: { board: BoardDocument; files?: Record<string, string> }) {
  localStorage.setItem('chakra-ui-color-mode', 'light')
  const host = document.body.appendChild(document.createElement('div'))
  const root = createRoot(host)
  flushSync(() =>
    root.render(
      <ChakraProvider theme={theme}>
        <BoardPicture board={input.board} maxSide={MAX_SIDE} links={input.files} />
      </ChakraProvider>,
    ),
  )
  await picturesLoaded(host)
  await pictureDrawn(FACES)
  return { screenshot: `#${PICTURE_ID}` }
}
