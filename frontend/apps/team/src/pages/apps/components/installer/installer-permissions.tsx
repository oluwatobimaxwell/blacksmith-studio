import { VStack } from '@chakra-ui/react'
import type { ReviewedPermission } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { InstallerPermission } from './installer-permission'
import { AppDetailSection } from '../detail/app-detail-section'

interface Props {
  permissions: readonly ReviewedPermission[]
  granted: readonly string[]
  onToggle: (scope: string) => void
}

/** What the app asks to do with the workspace's data: what it needs, then what it may be given. */
export function InstallerPermissions({ permissions, granted, onToggle }: Props) {
  return (
    <AppDetailSection title="It asks to">
      {permissions.length ? (
        <VStack align="stretch" spacing={0}>
          {permissions.map((permission) => (
            <InstallerPermission
              key={permission.scope}
              permission={permission}
              isGranted={granted.includes(permission.scope)}
              onToggle={onToggle}
            />
          ))}
        </VStack>
      ) : (
        <Text variant="muted" fontSize="sm">
          Nothing. It doesn't read or change the workspace's data.
        </Text>
      )}
    </AppDetailSection>
  )
}
