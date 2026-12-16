import { useRef } from 'react'
import { Zap } from 'lucide-react'
import { useQuickActionsMenu } from '../hooks/use-quick-actions-menu'
import type { QuickAction } from '../utils/quick-action'
import type { QuickActionsRequest } from '../hooks/use-quick-actions-request'
import { QuickActionsPanel } from './quick-actions-panel'
import { TrayPicker } from './tray-picker'

interface Props {
  /** The skills, sent as their slash commands, and the studio's actions on the pull request. */
  actions: readonly QuickAction[]
  isDisabled?: boolean
  /** Asks from a slash typed in the box, which open the menu narrowed to what followed it. */
  slash?: QuickActionsRequest | null
}

/** A tool in the composer: the teammate's skills and the pull request's actions, searchable and grouped by where they
 *  sit in the work, each run in one pick. The overview can open it narrowed to the stage the work is on, and a slash
 *  typed in the box opens it. */
export function QuickActionsMenu({ actions, isDisabled = false, slash = null }: Props) {
  const { isOpen, onOpen, onClose, initialQuery } = useQuickActionsMenu(slash)
  const searchRef = useRef<HTMLInputElement | null>(null)
  return (
    <TrayPicker
      label="Quick actions"
      tooltip="Actions"
      icon={<Zap size={15} aria-hidden />}
      isOpen={isOpen}
      onOpen={onOpen}
      onClose={onClose}
      isDisabled={isDisabled}
      searchRef={searchRef}
    >
      <QuickActionsPanel
        actions={actions}
        searchRef={searchRef}
        initialQuery={initialQuery}
        onPick={(action) => {
          onClose()
          action.run()
        }}
        onClose={onClose}
      />
    </TrayPicker>
  )
}
