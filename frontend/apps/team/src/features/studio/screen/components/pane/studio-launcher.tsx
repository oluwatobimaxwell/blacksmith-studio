import { Box, Center, SimpleGrid, VStack } from '@chakra-ui/react'
import { Flex, Heading } from '@blacksmith/ui-kit'
import type { StudioAddMenu, StudioTabsState } from '../../hooks/use-studio-tabs'
import { useAddTabPicks } from '../../hooks/use-add-tab-picks'
import { launcherGroups } from '../../utils/launcher-groups'
import { hasRecentPicks } from '../../utils/recent-picks'
import { LauncherAppsSection } from './launcher/launcher-apps-section'
import { LauncherHeading } from './launcher/launcher-heading'
import { LauncherNewChip } from './launcher/launcher-new-chip'
import { LauncherPageLink } from './launcher/launcher-page-link'
import { LauncherRecentList } from './launcher/launcher-recent-list'
import { NewAppDialog, useNewApp } from '@/features/app-builder'

interface Props {
  items: StudioTabsState['launcher']
  menu: StudioAddMenu
}

const noop = () => {}

/** With no tab open, the "+" menu laid out with room: a new artifact of each type, what is worth going back to, then
 *  every page the studio can open beside the chat, as plain lines in the order the work goes, and the workspace's
 *  apps apart. */
export function StudioLauncher({ items: { studio: items, apps }, menu }: Props) {
  const picks = useAddTabPicks(menu.target, noop)
  const hasRecent = hasRecentPicks(picks)
  const newApp = useNewApp()
  return (
    <Center flex={1} minH={0} px="lg" py="xxl" overflowY="auto">
      <VStack as="nav" aria-label="Open beside the chat" align="stretch" spacing="lg" w="full" maxW="560px" my="auto">
        <Heading size="md" color="ink" px="sm">
          Open beside the chat
        </Heading>
        {picks.kinds.length > 0 && (
          <Flex gap="sm" px="sm">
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
        )}
        {hasRecent && (
          <Box as="section" aria-label="Recent">
            <LauncherHeading>Recent</LauncherHeading>
            <LauncherRecentList picks={picks} />
          </Box>
        )}
        <Box as="section" aria-label="Pages" pt="sm" borderTopWidth="1px" borderColor="border.subtle">
          <SimpleGrid columns={{ base: 1, md: 2 }} spacingX="2px">
            {launcherGroups(items).flatMap(({ items: grouped }) =>
              grouped.map((item) => <LauncherPageLink key={item.value} item={item} />),
            )}
          </SimpleGrid>
        </Box>
        <LauncherAppsSection apps={apps} columns={2} onNewApp={newApp.onNew} />
      </VStack>
      <NewAppDialog newApp={newApp} />
    </Center>
  )
}
