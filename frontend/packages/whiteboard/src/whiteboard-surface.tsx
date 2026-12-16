import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { AgentFollowBadge } from './agent/agent-follow-badge'
import { AgentToast } from './agent/agent-toast'
import { BoardMapCorner } from './chrome/board-map/board-map-corner'
import { BoardCanvas } from './canvas/board-canvas'
import { BoardContextMenu } from './chrome/board-context-menu'
import { BoardToolbar } from './chrome/board-toolbar'
import { FloatingBar } from './chrome/floating-bar'
import { WordsEditor } from './editing/words-editor'
import { useBoardClipboard } from './hooks/use-board-clipboard'
import { useBoardKeys } from './hooks/use-board-keys'
import { useFocusAfterTyping } from './hooks/use-focus-after-typing'
import { useContextMenu } from './hooks/use-context-menu'
import { usePictureIntake } from './hooks/use-picture-intake'

/** What an open board shows: the canvas, the words being typed, the bar over what is selected, the right-click menu
 *  the tools, and its map and centring in the corner. It takes the keys while it has focus, copying and pasting, and pictures dropped on it. */
export function WhiteboardSurface({ barEnd, onStopAgent }: { barEnd?: ReactNode; onStopAgent?: () => void }) {
  const surface = useFocusAfterTyping<HTMLDivElement>()
  const onKeyDown = useBoardKeys()
  const menu = useContextMenu()
  const pictures = usePictureIntake()
  const clipboard = useBoardClipboard(pictures.onPaste)
  return (
    <Box
      position="relative"
      w="100%"
      h="100%"
      overflow="hidden"
      tabIndex={0}
      outline="none"
      ref={surface}
      onKeyDown={onKeyDown}
      onContextMenu={menu.open}
      onCopy={clipboard.onCopy}
      onCut={clipboard.onCut}
      onPaste={clipboard.onPaste}
      onDragOver={pictures.onDragOver}
      onDrop={pictures.onDrop}
    >
      <BoardCanvas />
      <WordsEditor />
      <FloatingBar />
      <BoardContextMenu at={menu.at} items={menu.items} close={menu.close} />
      <AgentToast />
      <BoardToolbar onPickPictures={pictures.canAdd ? pictures.pick : undefined} end={barEnd} />
      <BoardMapCorner />
      <AgentFollowBadge onStopAgent={onStopAgent} />
    </Box>
  )
}
