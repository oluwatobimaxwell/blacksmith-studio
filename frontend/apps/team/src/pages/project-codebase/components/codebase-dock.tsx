import { Laptop, RefreshCw, Share2 } from 'lucide-react'
import { ActionDock, ActionDockDivider, Button, IconButton, Tooltip } from '@blacksmith/ui-kit'
import type { UseCodebaseSummaryResult } from '@/shared/hooks'

interface Props {
  summary: UseCodebaseSummaryResult
  isMapOpen: boolean
  onToggleMap: () => void
  isSetupOpen: boolean
  onOpenSetup: () => void
}

/**
 * What you can do to this repository, gathered in one place.
 *
 * These three lived at the right of the toolbar, which is where a
 * page with a rail puts its actions — and this page has no rail, so
 * they were the only thing there, sharing a row with the repository's
 * name, its branch and the time it was last synced. That row is
 * context: it says what you are looking at. A dock says what you can
 * do. Keeping the two apart means neither has to be read to find the
 * other.
 *
 * Leaving stays in the toolbar. It is not an action on the codebase,
 * it is the way out of the page, and with no rail it is the only one —
 * so it belongs where somebody looks for a way out, in the corner,
 * rather than in a dock they have to notice first.
 *
 * The pill itself is `ActionDock`, which the run studio also floats
 * its controls in. What is in it stays here: the placement and the
 * ground are the parts worth sharing, not the buttons.
 */
export function CodebaseDock({ summary, isMapOpen, onToggleMap, isSetupOpen, onOpenSetup }: Props) {
  // Asking for a rebuild sets the snapshot to pending, which is
  // exactly when `canRebuild` goes false — so a control that only
  // reads that flag disappears the instant it is pressed and comes
  // back minutes later. Staying put and unavailable is the honest
  // answer: the button is still the right button, it is just busy.
  const isRebuilding = summary.isRebuilding || summary.isBuilding

  return (
    <ActionDock>
      {/* First, because it answers the question somebody has on
          arrival — which of these files matters — and running it is
          what they do after. */}
      <Button
        variant={isMapOpen ? 'subtle' : 'ghost'}
        size="sm"
        borderRadius="full"
        leftIcon={<Share2 size={13} aria-hidden />}
        onClick={onToggleMap}
        aria-pressed={isMapOpen}
      >
        Map
      </Button>

      <Button
        variant={isSetupOpen ? 'subtle' : 'ghost'}
        size="sm"
        borderRadius="full"
        leftIcon={<Laptop size={13} aria-hidden />}
        onClick={onOpenSetup}
        aria-pressed={isSetupOpen}
      >
        Run it locally
      </Button>

      {(summary.canRebuild || isRebuilding) && (
        <>
          <ActionDockDivider />
          <Tooltip
            label={isRebuilding ? 'Pulling the latest commits…' : 'Pull the latest commits into this copy'}
            placement="top"
            openDelay={300}
          >
            <IconButton
              aria-label="Refresh this copy of the repository"
              icon={<RefreshCw size={14} aria-hidden />}
              variant="ghost"
              size="sm"
              borderRadius="full"
              onClick={summary.rebuild}
              isLoading={isRebuilding}
            />
          </Tooltip>
        </>
      )}
    </ActionDock>
  )
}
