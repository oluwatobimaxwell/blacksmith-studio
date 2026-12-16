import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex, Skeleton, Text, useNavRailContext } from '@blacksmith/ui-kit'
import { useWorkspaceApp, workspaceKindOption } from '../../workspace-app'

export interface WorkspaceBrandProps {
  /** Undefined while it loads. */
  workspace?: { name: string; kind?: string }
  /** The line above the name: what this rail is for in the workspace. */
  eyebrow?: string
  /** In place of its kind's icon: an app with one kind of workspace puts its own logo there. */
  mark?: ReactNode
}

/**
 * What this rail belongs to, at the top of it: the workspace's name
 * under its kind's icon, the one setup shows for it.
 *
 * A name rather than a switcher: the account menu at the foot already
 * switches workspaces. Collapsed it is the mark alone, like every other
 * row at that width.
 */
export function WorkspaceBrand({ workspace, eyebrow = 'Workspace', mark }: WorkspaceBrandProps) {
  const app = useWorkspaceApp()
  const { isCollapsed } = useNavRailContext()

  if (!workspace) {
    return isCollapsed ? <Skeleton w="32px" h="32px" borderRadius="md" /> : <Skeleton height="44px" borderRadius="md" />
  }

  const KindIcon = workspaceKindOption(app, workspace.kind).icon
  const shown = mark ?? (
    <Flex
      align="center"
      justify="center"
      boxSize="32px"
      flexShrink={0}
      borderRadius="md"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface.paper"
      color="ink.muted"
    >
      <KindIcon size={16} strokeWidth={1.8} aria-hidden />
    </Flex>
  )

  if (isCollapsed) return shown

  return (
    <Flex align="center" gap="sm" px="2px" py="xs" minW={0}>
      {shown}
      <Box minW={0}>
        <Text variant="eyebrow" fontSize="10px" color="ink.faint">
          {eyebrow}
        </Text>
        <Text fontSize="13.5px" fontWeight={600} color="ink" noOfLines={1} title={workspace.name}>
          {workspace.name}
        </Text>
      </Box>
    </Flex>
  )
}
