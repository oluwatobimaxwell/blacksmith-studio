import { useMemo } from 'react'
import { Flex, Heading, type SettingsRailProps } from '@blacksmith/ui-kit'
import { USER_SETTINGS_SECTIONS } from '../utils/settings-sections'

/**
 * Builds the personal-settings rail config consumed by `SettingsModal` —
 * a wider rail (280px) topped with a "Settings" heading.
 */
export function useUserSettingsRail(): SettingsRailProps {
  const entries = useMemo(
    () =>
      USER_SETTINGS_SECTIONS.map((s) => ({
        slug: s.slug,
        label: s.label,
        icon: s.icon,
        danger: s.danger,
        group: s.group,
        href: s.path,
      })),
    [],
  )

  return {
    entries,
    header: (
      <Flex direction="column" gap="xs" px="md" pt="xs" pb="sm">
        <Heading as="h2" size="md" lineHeight="1.1">
          Settings
        </Heading>
      </Flex>
    ),
  }
}
