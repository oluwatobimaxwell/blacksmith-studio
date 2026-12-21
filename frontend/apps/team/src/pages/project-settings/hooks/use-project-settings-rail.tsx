import { useMemo } from 'react'
import { Flex, Heading, Text, type SettingsRailProps } from '@blacksmith/ui-kit'
import { useCurrentProject } from '@blacksmith/common/hooks'
import type { SectionAccess } from '../utils/section-access'
import { useSettingsRailEntries } from './use-settings-rail-entries'

/** The project settings modal's rail: the sections this project shows the reader, under the project's name. */
export function useProjectSettingsRail(access: SectionAccess | undefined): SettingsRailProps {
  const { project } = useCurrentProject()
  const entries = useSettingsRailEntries(access)
  const name = project?.name ?? ''
  return useMemo(
    () => ({
      entries,
      configurationLabel: 'Project',
      header: (
        <Flex direction="column" gap="xs" px="md" pt="xs" pb="sm">
          <Heading as="h2" size="md" lineHeight="1.1">
            Project settings
          </Heading>
          <Text fontSize="12.5px" color="ink.muted" noOfLines={1}>
            {name}
          </Text>
        </Flex>
      ),
    }),
    [entries, name],
  )
}
