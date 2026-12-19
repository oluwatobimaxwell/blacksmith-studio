import { Plus } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import type { ComposerAttach } from '@blacksmith/ui-kit'
import { IconButton, Popover, PopoverContent, PopoverTrigger, Tooltip } from '@blacksmith/ui-kit'
import type { CodebaseSource } from '@blacksmith/common/queries/projects'
import type { ChatTarget } from '@/api/hooks/chat'
import { AppCardPickerModal } from '../../apps/components/card-picker'
import { useAppCardPicking } from '../hooks/use-app-card-picking'
import type { StudioComposer } from '../hooks/use-studio-composer'
import { usePlusMenuPickers } from '../hooks/use-plus-menu-pickers'
import type { QuickAction } from '../utils/quick-action'
import { MentionPickerPanel } from './mention-picker-panel'
import { PlusMenuCard } from './plus-menu-card'
import { PlusMenuFlyout } from './plus-menu-flyout'
import { PlusMenuList } from './plus-menu-list'

interface Props {
  projectId: string
  /** The chat, for the apps' card pickers. */
  target: ChatTarget
  composer: StudioComposer
  /** The kit's attach button's part: the file picker, and whether it may open. */
  attach: ComposerAttach
  source: CodebaseSource
  /** The skills and the pull request's actions. */
  quickActions: readonly QuickAction[]
}

/** The composer's `+`: what can go with the message, files and photos, the codebase's files, a ticket, the review's
 *  notes, an app's card (picked on the app's screen), a quick action, and how the agent works, each picker opening beside the list as its line is pointed at. A
 *  dot on it says review notes wait. `\` and `/` typed in the box open it on the files and the quick actions. */
export function ComposerPlusMenu({ projectId, target, composer, attach, source, quickActions }: Props) {
  const menu = composer.plusMenu
  const pickers = usePlusMenuPickers(projectId, menu, composer.slashActions, composer.canPickTicket)
  const reviewCount = composer.reviewIssues.count
  const cards = useAppCardPicking(target, menu, composer.addAppCard)

  return (
    <>
      <Popover
        isOpen={menu.isOpen}
        onOpen={menu.open}
        onClose={pickers.close}
        placement="top-start"
        isLazy
        lazyBehavior="unmount"
        initialFocusRef={pickers.searchRef}
      >
        <Tooltip label="Add to your message" placement="top" openDelay={300}>
          <Box display="inline-flex" position="relative">
            <PopoverTrigger>
              <IconButton
                aria-label={
                  reviewCount ? `Add to your message, ${reviewCount} review notes waiting` : 'Add to your message'
                }
                icon={<Plus size={16} aria-hidden />}
                variant="subtle"
                size="sm"
                borderRadius="lg"
                isDisabled={composer.isDisabled}
              />
            </PopoverTrigger>
            {reviewCount > 0 && (
              <Box
                position="absolute"
                top="5px"
                right="5px"
                boxSize="6px"
                borderRadius="full"
                bg="brand"
                pointerEvents="none"
                aria-hidden
              />
            )}
          </Box>
        </Tooltip>
        {/* No card of its own: the list and the picker beside it are each one, and the `@` search stands alone. */}
        <PopoverContent
          inPortal
          w={menu.view === 'mention' ? '420px' : '280px'}
          p={0}
          bg="transparent"
          border="none"
          boxShadow="none"
          _focus={{ outline: 'none' }}
        >
          {menu.view === 'mention' ? (
            <PlusMenuCard>
              <MentionPickerPanel
                projectId={projectId}
                source={source}
                canPickTicket={composer.canPickTicket}
                searchRef={pickers.searchRef}
                adds={{ reference: composer.fileMention.pick, ticket: composer.pickTicket, doc: composer.addDoc }}
                onClose={composer.fileMention.close}
              />
            </PlusMenuCard>
          ) : (
            <Box position="relative">
              <PlusMenuCard ref={pickers.flyout.listRef} overflow="visible">
                <PlusMenuList
                  menu={menu}
                  attach={attach}
                  ticketCount={composer.canPickTicket ? pickers.tickets.count : null}
                  artifactCount={pickers.artifactCount}
                  reviewCount={reviewCount}
                  workingStyle={pickers.working.style}
                  appCards={cards.offers}
                  onPickAppCard={cards.pick}
                />
              </PlusMenuCard>
              {menu.view !== 'root' && (
                <PlusMenuFlyout
                  projectId={projectId}
                  view={menu.view}
                  attach={attach}
                  composer={composer}
                  pickers={pickers}
                  source={source}
                  quickActions={quickActions}
                  boxRef={pickers.flyout.flyoutRef}
                  top={pickers.flyout.top}
                />
              )}
            </Box>
          )}
        </PopoverContent>
      </Popover>
      <AppCardPickerModal target={target} offered={cards.picking} onPicked={cards.picked} onClose={cards.close} />
    </>
  )
}
