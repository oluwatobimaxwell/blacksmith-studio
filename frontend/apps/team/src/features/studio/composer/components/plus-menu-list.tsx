import { FolderTree, ListTodo, MessageSquareWarning, Paperclip, Shapes, Zap } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import type { ComposerAttach } from '@blacksmith/ui-kit'
import { Divider } from '@blacksmith/ui-kit'
import { CountPill } from '@/shared/components/count-pill'
import type { WorkingStyleOption } from '../../screen/utils/working-styles'
import { outsideAppIcon } from '../../apps/utils/app-icon'
import type { ComposerAppCard } from '../../apps/utils/app-card'
import type { PlusMenu } from '../hooks/use-plus-menu'
import { PlusMenuRow } from './plus-menu-row'

interface Props {
  menu: PlusMenu
  attach: ComposerAttach
  /** How many open tickets, where one can be picked; none where it cannot. */
  ticketCount: number | null
  artifactCount: number
  reviewCount: number
  workingStyle: WorkingStyleOption
  /** The cards the project's apps add, each picked on its app's screen. */
  appCards: readonly ComposerAppCard[]
  onPickAppCard: (offered: ComposerAppCard) => void
}

/** The `+` menu's list: files from your computer, then what the project holds, then the cards its apps add, then how
 *  the agent works. A line with
 *  a picker opens it beside the list when pointed at or picked. */
export function PlusMenuList({
  menu,
  attach,
  ticketCount,
  artifactCount,
  reviewCount,
  workingStyle,
  appCards,
  onPickAppCard,
}: Props) {
  const StyleIcon = workingStyle.icon
  return (
    <Box p="xs" role="menu" aria-label="Add to your message">
      <PlusMenuRow
        icon={<Paperclip size={15} aria-hidden />}
        label="Add files or photos"
        isDisabled={attach.isDisabled}
        opensPicker
        isActive={menu.view === 'upload'}
        onClick={() => menu.show('upload')}
      />
      <Divider my="xs" borderColor="border.subtle" />
      <PlusMenuRow
        icon={<FolderTree size={15} aria-hidden />}
        label="Add from the codebase"
        shortcut="\"
        opensPicker
        isActive={menu.view === 'files'}
        onClick={() => menu.show('files')}
      />
      {ticketCount !== null && (
        <PlusMenuRow
          icon={<ListTodo size={15} aria-hidden />}
          label="Add a ticket"
          detail={<CountPill count={ticketCount} />}
          opensPicker
          isActive={menu.view === 'tickets'}
          onClick={() => menu.show('tickets')}
        />
      )}
      <PlusMenuRow
        icon={<Shapes size={15} aria-hidden />}
        label="Add an artifact"
        detail={<CountPill count={artifactCount} />}
        opensPicker
        isActive={menu.view === 'artifacts'}
        onClick={() => menu.show('artifacts')}
      />
      {reviewCount > 0 && (
        <PlusMenuRow
          icon={<MessageSquareWarning size={15} aria-hidden />}
          label="Add review notes"
          detail={<CountPill count={reviewCount} />}
          opensPicker
          isActive={menu.view === 'review'}
          onClick={() => menu.show('review')}
        />
      )}
      {appCards.length > 0 && <Divider my="xs" borderColor="border.subtle" />}
      {appCards.map((offered) => (
        <PlusMenuRow
          key={`${offered.api.installationId}:${offered.card.kind}`}
          icon={outsideAppIcon(offered.card.icon)}
          label={offered.card.label}
          detail={offered.appName}
          onClick={() => onPickAppCard(offered)}
        />
      ))}
      <Divider my="xs" borderColor="border.subtle" />
      <PlusMenuRow
        icon={<Zap size={15} aria-hidden />}
        label="Quick actions"
        shortcut="/"
        opensPicker
        isActive={menu.view === 'actions'}
        onClick={() => menu.show('actions')}
      />
      <PlusMenuRow
        icon={<StyleIcon size={15} aria-hidden />}
        label="Working style"
        detail={workingStyle.label}
        opensPicker
        isActive={menu.view === 'style'}
        onClick={() => menu.show('style')}
      />
    </Box>
  )
}
