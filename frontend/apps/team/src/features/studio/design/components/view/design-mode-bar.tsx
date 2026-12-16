import { CircleHelp, MousePointer2, Scissors, SquareMousePointer, StickyNote } from 'lucide-react'
import { Divider, Flex } from '@blacksmith/ui-kit'
import type { ChatTarget } from '@/api/hooks/chat'
import type { DesignModes } from '../../hooks/use-design-modes'
import type { DesignNoteComposerState } from '../../hooks/use-design-note-composer'
import { DESIGN_KEY_OF } from '../../utils/design-modes'
import { DesignReviewActions } from '../design-review/design-review-actions'
import { DesignBarButton } from './design-bar-button'

interface Props {
  target: ChatTarget
  composer: DesignNoteComposerState
  modes: DesignModes
  /** Opens how to put the snip script on the site; left out while it is there. */
  onSetup?: () => void
}

/** Floating over the page, for everyone: using it as anyone would, picking an element on it, or snipping part of it to
 *  draw on, each a key away, and writing a note, for whoever may review; approving the design or asking for changes, for
 *  whoever may decide; and, while the site lacks the snip script, how to add it. */
export function DesignModeBar({ target, composer, modes, onSetup }: Props) {
  const { snip } = composer
  return (
    <Flex
      role="toolbar"
      aria-label="Design review"
      align="center"
      gap="2px"
      p="4px"
      borderRadius="full"
      bg="surface.raised"
      borderWidth="1px"
      borderColor="border.subtle"
      boxShadow="lg"
    >
      {composer.canWrite && (modes.canSnip || modes.canPick) && (
        <>
          <DesignBarButton
            label="Browse"
            icon={<MousePointer2 size={14} aria-hidden />}
            keyLabel={DESIGN_KEY_OF.browse}
            hint="use the page"
            isActive={modes.isBrowsing}
            onClick={modes.browse}
          />
          {modes.canPick && (
            <DesignBarButton
              label="Pick"
              icon={<SquareMousePointer size={14} aria-hidden />}
              keyLabel={DESIGN_KEY_OF.pick}
              hint="click an element to note it"
              isActive={composer.pick.isPicking}
              onClick={modes.pick}
            />
          )}
          {modes.canSnip && (
            <DesignBarButton
              label="Snip"
              icon={<Scissors size={14} aria-hidden />}
              keyLabel={DESIGN_KEY_OF.snip}
              hint={snip.isPromptFree ? 'drag over a part to draw on' : 'share this tab, then drag over a part'}
              isActive={snip.isChoosing}
              isLoading={snip.isBusy}
              onClick={modes.snip}
            />
          )}
          <Divider orientation="vertical" h="16px" borderColor="border.subtle" mx="4px" />
        </>
      )}
      {composer.canWrite && (
        <>
          <DesignBarButton
            label="Note"
            icon={<StickyNote size={14} aria-hidden />}
            keyLabel={DESIGN_KEY_OF.note}
            hint="write about this page"
            onClick={composer.open}
          />
          <Divider orientation="vertical" h="16px" borderColor="border.subtle" mx="4px" />
        </>
      )}
      <DesignReviewActions target={target} inBar />
      {onSetup && (
        <DesignBarButton
          label="Set up picking"
          icon={<CircleHelp size={14} aria-hidden />}
          hint="picking and snipping need a script on the site"
          onClick={onSetup}
        />
      )}
    </Flex>
  )
}
