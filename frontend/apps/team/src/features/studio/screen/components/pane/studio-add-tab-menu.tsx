import { History, LayoutGrid, Plus } from 'lucide-react'
import { Divider, Flex, IconButton, Popover, PopoverContent, PopoverTrigger, useDisclosure } from '@blacksmith/ui-kit'
import type { StudioAddMenu } from '../../hooks/use-studio-tabs'
import { useAddTabPicks } from '../../hooks/use-add-tab-picks'
import { hasRecentPicks } from '../../utils/recent-picks'
import { LauncherAppsList } from './launcher/launcher-apps-list'
import { LauncherNewRow } from './launcher/launcher-new-row'
import { LauncherPageLink } from './launcher/launcher-page-link'
import { LauncherRecentList } from './launcher/launcher-recent-list'
import { LauncherSubmenu } from './launcher/launcher-submenu'
import { NewAppDialog, useNewApp } from '@/features/app-builder'

/** The "+" after the tabs, as one list in the way of Claude's menus: a new artifact of each type, what to pick up
 *  again and the workspace's apps each in a list beside it, and every page the studio can open beside the chat. It
 *  stays open while an artifact is made. */
export function StudioAddTabMenu({ menu }: { menu: StudioAddMenu }) {
  const { isOpen, onOpen, onClose } = useDisclosure()
  const picks = useAddTabPicks(menu.target, onClose)
  const hasRecent = hasRecentPicks(picks)
  const newApp = useNewApp(onClose)
  const hasApps = menu.apps.length > 0 || Boolean(newApp.onNew)
  return (
    <>
      <Popover placement="bottom-start" isOpen={isOpen} onOpen={onOpen} onClose={onClose} isLazy>
        <PopoverTrigger>
          <IconButton aria-label="Open a tab" icon={<Plus size={16} />} variant="ghost" size="sm" color="ink.muted" />
        </PopoverTrigger>
        <PopoverContent w="260px" p="xs">
          <Flex direction="column">
            {picks.kinds.map((kind) => (
              <LauncherNewRow
                key={kind.format}
                format={kind.format}
                isMaking={picks.creating === kind.format}
                isWaiting={picks.creating !== null && picks.creating !== kind.format}
                onMake={kind.onMake}
              />
            ))}
            {hasRecent && (
              <LauncherSubmenu icon={<History size={15} />} label="Recent">
                <LauncherRecentList picks={picks} onPicked={onClose} />
              </LauncherSubmenu>
            )}
            {(picks.kinds.length > 0 || hasRecent) && <Divider my="xs" />}
            {menu.pages.map((page) => (
              <LauncherPageLink key={page.value} item={page} onPicked={onClose} />
            ))}
            {hasApps && (
              <>
                <Divider my="xs" />
                <LauncherSubmenu icon={<LayoutGrid size={15} />} label="Apps">
                  <LauncherAppsList apps={menu.apps} onPicked={onClose} onNewApp={newApp.onNew} />
                </LauncherSubmenu>
              </>
            )}
          </Flex>
        </PopoverContent>
      </Popover>
      <NewAppDialog newApp={newApp} />
    </>
  )
}
