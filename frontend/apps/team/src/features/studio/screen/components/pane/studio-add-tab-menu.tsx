import { Plus } from 'lucide-react'
import { Box, SimpleGrid } from '@chakra-ui/react'
import { Flex, IconButton, Popover, PopoverContent, PopoverTrigger, useDisclosure } from '@blacksmith/ui-kit'
import type { StudioAddMenu } from '../../hooks/use-studio-tabs'
import { useAddTabPicks } from '../../hooks/use-add-tab-picks'
import { LauncherAppsSection } from './launcher/launcher-apps-section'
import { LauncherHeading } from './launcher/launcher-heading'
import { LauncherNewChip } from './launcher/launcher-new-chip'
import { LauncherPageLink } from './launcher/launcher-page-link'
import { hasRecentPicks } from '../../utils/recent-picks'
import { LauncherRecentList } from './launcher/launcher-recent-list'
import { NewAppDialog, useNewApp } from '@/features/app-builder'

/** The "+" after the tabs, as the launcher in small: a new artifact of each type, this chat's artifacts and the
 *  project's recent sprints to pick up again, each in a tab of its own, then every page the studio can open beside the
 *  chat, and the workspace's apps apart. It stays open while an artifact is made. */
export function StudioAddTabMenu({ menu }: { menu: StudioAddMenu }) {
  const { isOpen, onOpen, onClose } = useDisclosure()
  const picks = useAddTabPicks(menu.target, onClose)
  const hasRecent = hasRecentPicks(picks)
  const newApp = useNewApp(onClose)
  return (
    <>
      <Popover placement="bottom-start" isOpen={isOpen} onOpen={onOpen} onClose={onClose} isLazy>
        <PopoverTrigger>
          <IconButton aria-label="Open a tab" icon={<Plus size={16} />} variant="ghost" size="sm" color="ink.muted" />
        </PopoverTrigger>
        <PopoverContent w="380px" maxH="min(620px, 80vh)" overflowY="auto" p="sm">
          <Flex direction="column" gap="md">
            {picks.kinds.length > 0 && (
              <Box as="section" aria-label="Start something">
                <LauncherHeading>Start something</LauncherHeading>
                <Flex gap="xs" px="xs">
                  {picks.kinds.map((kind) => (
                    <LauncherNewChip
                      key={kind.format}
                      format={kind.format}
                      isMaking={picks.creating === kind.format}
                      isWaiting={picks.creating !== null && picks.creating !== kind.format}
                      onMake={kind.onMake}
                    />
                  ))}
                </Flex>
              </Box>
            )}
            {hasRecent && (
              <Box as="section" aria-label="Jump back in">
                <LauncherHeading>Jump back in</LauncherHeading>
                <LauncherRecentList picks={picks} onPicked={onClose} />
              </Box>
            )}
            <Box as="section" aria-label="Open" pt="sm" borderTopWidth="1px" borderColor="border.subtle">
              <LauncherHeading>Open</LauncherHeading>
              <SimpleGrid columns={2} spacingX="2px">
                {menu.pages.map((page) => (
                  <LauncherPageLink key={page.value} item={page} onPicked={onClose} />
                ))}
              </SimpleGrid>
            </Box>
            <LauncherAppsSection apps={menu.apps} columns={2} onPicked={onClose} onNewApp={newApp.onNew} />
          </Flex>
        </PopoverContent>
      </Popover>
      <NewAppDialog newApp={newApp} />
    </>
  )
}
