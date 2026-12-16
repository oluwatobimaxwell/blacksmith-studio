import { Flex, SettingsSectionPage, Skeleton } from '@blacksmith/ui-kit'
import { useOrgContext } from '../../components/org-context'
import { MoreAccessFootnote } from './components/more-access-footnote'
import { PermissionsList } from './components/permissions-list'
import { useAllowedCapabilities } from './hooks/use-allowed-capabilities'

/**
 * "Here's what you can do in this workspace" — a read-only summary
 * of every capability the caller currently has. Denials are hidden;
 * the roster reflects only what the user can actually reach so the
 * summary mirrors what they'll see in the org menus. Always
 * accessible to any authenticated user.
 */
export default function PermissionsSection() {
  const { workspaceId } = useOrgContext()
  const caps = useAllowedCapabilities(workspaceId)

  return (
    <SettingsSectionPage
      title="Permissions"
      description="Everything your role can do in this workspace, which is what the menus show you."
      isLoading={caps.isLoading}
      loadingState={
        <Flex direction="column" gap="md">
          <Skeleton height="60px" borderRadius="md" />
          <Skeleton height="60px" borderRadius="md" />
          <Skeleton height="60px" borderRadius="md" />
        </Flex>
      }
    >
      <Flex direction="column" gap="md">
        <PermissionsList allowed={caps.allowed} />
        {caps.missingSome && <MoreAccessFootnote />}
      </Flex>
    </SettingsSectionPage>
  )
}
