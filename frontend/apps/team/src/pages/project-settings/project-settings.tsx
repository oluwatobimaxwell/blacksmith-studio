import { Outlet, useParams } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Flex, PAGE_SIZE_MAX_W, SettingsPageWidth } from '@blacksmith/ui-kit'
import { ShellPageHead } from '@/shared/components/shell-page-head'
import { SectionGuard } from './components/section-guard'
import { SettingsSectionsList } from './components/settings-sections-list'
import { useSectionAccess } from './hooks/use-section-access'
import { useSettingsRailEntries } from './hooks/use-settings-rail-entries'

/** The project's settings beside the studio's sidebar, in Claude's form: the "Settings" title, the sections listed
 *  down the left of the page, and the one open beside them with its save bar at its foot. */
export default function ProjectSettingsPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const access = useSectionAccess(projectId)
  const entries = useSettingsRailEntries(access)

  if (!projectId) return null

  return (
    <Box maxW={PAGE_SIZE_MAX_W.xl} mx="auto" px={{ base: 'lg', md: 'xxl' }} pt="xl" minH="full">
      <ShellPageHead title="Settings" />
      <Flex align="flex-start" gap="lg">
        <SettingsSectionsList entries={entries} />
        <Box flex={1} minW={0}>
          <SettingsPageWidth.Provider value={PAGE_SIZE_MAX_W.md}>
            <SectionGuard access={access}>
              <Outlet />
            </SectionGuard>
          </SettingsPageWidth.Provider>
        </Box>
      </Flex>
    </Box>
  )
}
