import { useMemo } from 'react'
import { Flex, Heading, Text, type SettingsRailProps } from '@blacksmith/ui-kit'
import { useOrgGroupTabs } from '../../../hooks/use-org-group-tabs'
import { useOrgSettingsTabs } from '../../../hooks/use-org-settings-tabs'
import { BILLING_GROUP } from '../../../utils/sections'
import { useOrgContext } from '../../org-context'
import { workspaceSettingsEntries } from '../utils/workspace-settings-entries'

/** The workspace settings modal's rail: the settings and billing pages this person may open, under the workspace's
 *  name. */
export function useWorkspaceSettingsRail(): SettingsRailProps {
  const { organization } = useOrgContext()
  const settings = useOrgSettingsTabs()
  const billing = useOrgGroupTabs(BILLING_GROUP)
  const entries = useMemo(() => workspaceSettingsEntries(settings, billing), [settings, billing])

  return {
    entries,
    configurationLabel: 'Workspace',
    // Seven rows under three headings: a filter over them would never earn its row.
    showSearch: false,
    header: (
      <Flex direction="column" gap="xs" px="md" pt="xs" pb="sm">
        <Heading as="h2" size="md" lineHeight="1.1">
          Workspace settings
        </Heading>
        <Text fontSize="12.5px" color="ink.muted" noOfLines={1}>
          {organization.name}
        </Text>
      </Flex>
    ),
  }
}
