import { Box } from '@chakra-ui/react'
import type { ChatTarget } from '@/api/hooks/chat'
import type { DesignModes } from '../../hooks/use-design-modes'
import type { DesignNoteComposerState } from '../../hooks/use-design-note-composer'
import { DesignNoteComposer } from '../design-notes/design-note-composer'
import { SketchEditor } from '../sketch/sketch-editor'
import { SnipOverlay } from '../snip/snip-overlay'
import { DesignModeBar } from './design-mode-bar'
import { PickHint } from './pick-hint'

interface Props {
  target: ChatTarget
  composer: DesignNoteComposerState
  modes: DesignModes
  /** Opens how to put the snip script on the site; left out while it is there. */
  onSetup?: () => void
}

/** Over the page: the floating bar, or the note being written in its place, at its foot; the snip overlay while
 *  part of the page is chosen, with the bar and note out of its way; the hint while an element is picked; and the
 *  drawing step a screenshot goes through. Whoever cannot review the design gets the bar only while it has something
 *  for them: how to set the site up for picking. */
export function DesignNoteOverlay({ target, composer, modes, onSetup }: Props) {
  if (!composer.canWrite && !onSetup) return null
  const bar = (
    <Box
      display={composer.canWrite && composer.snip.isChoosing ? 'none' : undefined}
      position="absolute"
      bottom="lg"
      left="50%"
      transform="translateX(-50%)"
      zIndex={2}
      w={composer.canWrite && composer.isOpen ? 'min(640px, calc(100% - 32px))' : 'auto'}
    >
      {composer.canWrite && composer.isOpen ? (
        <DesignNoteComposer composer={composer} />
      ) : (
        <DesignModeBar target={target} composer={composer} modes={modes} onSetup={onSetup} />
      )}
    </Box>
  )
  if (!composer.canWrite) return bar
  return (
    <>
      <SnipOverlay snip={composer.snip} />
      <PickHint pick={composer.pick} />
      {bar}
      <SketchEditor {...composer.picture.editor} />
    </>
  )
}
