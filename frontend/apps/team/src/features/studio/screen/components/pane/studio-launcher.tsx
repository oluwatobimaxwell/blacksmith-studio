import { Box, Center, SimpleGrid, VStack, Wrap, WrapItem } from '@chakra-ui/react'
import { Divider, Flex, Heading, Text } from '@blacksmith/ui-kit'
import type { StudioAddMenu, StudioTabsState } from '../../hooks/use-studio-tabs'
import { useAddTabPicks } from '../../hooks/use-add-tab-picks'
import { launcherGroups, pagesFitOneRow } from '../../utils/launcher-groups'
import { hasRecentPicks } from '../../utils/recent-picks'
import { LauncherAppsSection } from './launcher/launcher-apps-section'
import { LauncherHeading } from './launcher/launcher-heading'
import { LauncherNewCard } from './launcher/launcher-new-card'
import { LauncherPageLink } from './launcher/launcher-page-link'
import { LauncherPageChip } from './launcher/launcher-page-chip'
import { LauncherRecentList } from './launcher/launcher-recent-list'
import { NewAppDialog, useNewApp } from '@/features/app-builder'

interface Props {
  items: StudioTabsState['launcher']
  menu: StudioAddMenu
}

const noop = () => {}

/** With no tab open: a new artifact of each type, what is worth going back to, then every page the studio can open
 *  beside the chat: one row of tiles when there are few, else a column for each part of the work (doing it, checking
 *  it, shipping it), then the workspace's apps apart. */
export function StudioLauncher({ items: { studio: items, apps }, menu }: Props) {
  const picks = useAddTabPicks(menu.target, noop)
  const hasRecent = hasRecentPicks(picks)
  const newApp = useNewApp()
  return (
    <Center flex={1} minH={0} px="lg" py="xxl" overflowY="auto">
      <VStack as="nav" aria-label="Open beside the chat" align="stretch" spacing="xl" w="full" maxW="680px" my="auto">
        <Box px="sm">
          <Heading size="md" color="ink">
            Open beside the chat
          </Heading>
          <Text variant="muted" mt="xs">
            Start something new, pick up where you left off, or open a page.
          </Text>
        </Box>
        {picks.kinds.length > 0 && (
          <Box as="section" aria-label="Start something">
            <LauncherHeading>Start something</LauncherHeading>
            <Flex gap="sm" px="sm">
              {picks.kinds.map((kind) => (
                <LauncherNewCard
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
            <LauncherRecentList picks={picks} />
          </Box>
        )}
        {pagesFitOneRow(items) ? (
          <Box as="section" aria-label="Pages">
            <Divider mx="sm" w="auto" mb="md" />
            <LauncherHeading>Pages</LauncherHeading>
            <Wrap spacing="sm" px="sm">
              {items.map((item) => (
                <WrapItem key={item.value}>
                  <LauncherPageChip item={item} />
                </WrapItem>
              ))}
            </Wrap>
          </Box>
        ) : (
          <SimpleGrid
            columns={{ base: 1, md: 3 }}
            spacing="md"
            mx="sm"
            pt="md"
            borderTopWidth="1px"
            borderColor="border.subtle"
          >
            {launcherGroups(items).map(({ group, items: grouped }) => (
              <Box key={group} as="section" aria-label={group}>
                <LauncherHeading>{group}</LauncherHeading>
                {grouped.map((item) => (
                  <LauncherPageLink key={item.value} item={item} />
                ))}
              </Box>
            ))}
          </SimpleGrid>
        )}
        <Box mx="sm">
          <LauncherAppsSection apps={apps} columns={3} onNewApp={newApp.onNew} />
        </Box>
      </VStack>
      <NewAppDialog newApp={newApp} />
    </Center>
  )
}
